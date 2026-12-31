// ==========================================
// MEDISHARE MACHINE LEARNING ROUTES
// ==========================================

const express = require("express");

// Import database models

const User = require("../models/User");

const Medicine = require("../models/Medicine");

const MedicineRequest =
    require("../models/MedicineRequest");

// Import authentication middleware

const {
    protect
} = require("../middleware/authMiddleware");

// Import role authorization middleware

const {
    authorizeRoles
} = require("../middleware/roleMiddleware");

const router = express.Router();

// ==========================================
// ML SERVICE CONFIGURATION
// ==========================================

const ML_SERVICE_URL =
    process.env.ML_SERVICE_URL ||
    "http://127.0.0.1:8000";

const MAX_CANDIDATES = 500;

const MAX_ML_QUANTITY = 100000;

// ==========================================
// AUTHENTICATION AND AUTHORIZATION
// ==========================================

router.use(protect);

router.use(
    authorizeRoles("donor", "ngo", "admin")
);

// ==========================================
// SYNTHETIC DEMO MODE
// ==========================================

router.use((req, res, next) => {

    if (
        process.env.MEDISHARE_ML_DEMO !== "true"
    ) {

        return res.status(503).json({

            success: false,

            message:
                "Synthetic ML demonstration mode is disabled."

        });

    }

    next();

});

// ==========================================
// FASTAPI COMMUNICATION HELPER
// ==========================================

async function callMLService(endpoint, method, data) {

    const options = {

        method,

        headers: {

            "Content-Type": "application/json"

        },

        signal: AbortSignal.timeout(10000),

        redirect: "error"

    };

    if (data !== undefined) {

        options.body = JSON.stringify(data);

    }

    const response = await fetch(

        `${ML_SERVICE_URL}${endpoint}`,

        options

    );

    const result = await response.json();

    return {

        status: response.status,

        data: result

    };

}

// ==========================================
// COMMON RESPONSE HANDLER
// ==========================================

async function handleMLRequest(
    res,
    endpoint,
    method,
    data
) {

    try {

        const result = await callMLService(

            endpoint,

            method,

            data

        );

        if (result.status >= 500) {

            return res.status(502).json({

                success: false,

                message:
                    "The ML service could not process this request."

            });

        }

        return res.status(
            result.status
        ).json(result.data);

    } catch (error) {

        console.error(

            "ML service error:",

            error.name

        );

        return res.status(503).json({

            success: false,

            message:
                "ML service is currently unavailable."

        });

    }

}

// ==========================================
// ML HEALTH CHECK
// GET /api/ml/health
// ==========================================

router.get("/health", async (req, res) => {

    return handleMLRequest(

        res,

        "/health",

        "GET"

    );

});

// ==========================================
// DEMAND PREDICTION
// POST /api/ml/demand
// ==========================================

router.post("/demand", async (req, res) => {

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {

        return res.status(400).json({

            success: false,

            message: "Invalid request body."

        });

    }

    return handleMLRequest(

        res,

        "/predict-demand",

        "POST",

        req.body

    );

});

// ==========================================
// WASTAGE RISK PREDICTION
// POST /api/ml/wastage
// ==========================================

router.post("/wastage", async (req, res) => {

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {

        return res.status(400).json({

            success: false,

            message: "Invalid request body."

        });

    }

    return handleMLRequest(

        res,

        "/predict-wastage",

        "POST",

        req.body

    );

});

// ==========================================
// REGIONAL DEMAND HOTSPOTS
// GET /api/ml/hotspots
// ==========================================

router.get("/hotspots", async (req, res) => {

    return handleMLRequest(

        res,

        "/hotspots",

        "GET"

    );

});

// ==========================================
// DATABASE-BACKED SMART MATCHING
// GET /api/ml/matches
// ==========================================

router.get(

    "/matches",

    authorizeRoles("admin"),

    async (req, res) => {

        try {

            // **********************************
            // STEP 1: GET CURRENT UTC DATE
            // **********************************

            const today = new Date();

            today.setUTCHours(0, 0, 0, 0);

            // **********************************
            // STEP 2: RETRIEVE PENDING REQUESTS
            // **********************************

            const requestResults =
                await MedicineRequest.find({

                    status: "Pending",

                    demoOnly: true

                })
                .select(
                    "_id medicineId donorId ngoId " +
                    "requestedQuantity createdAt"
                )
                .sort({

                    createdAt: 1,

                    _id: 1

                })
                .limit(MAX_CANDIDATES + 1)
                .lean();

            const hasMoreRequests =
                requestResults.length > MAX_CANDIDATES;

            const pendingRequests =
                requestResults.slice(0, MAX_CANDIDATES);

            // **********************************
            // STEP 3: HANDLE EMPTY REQUEST LIST
            // **********************************

            if (pendingRequests.length === 0) {

                return res.json({

                    success: true,

                    algorithm: "Quantity Fit + FIFO",

                    total_candidates: 0,

                    total_matches: 0,

                    scanned_requests: 0,

                    has_more_requests: false,

                    matches: [],

                    demo_only: true,

                    message:
                        "No pending synthetic medicine requests found."

                });

            }

            // **********************************
            // STEP 4: COLLECT MEDICINE IDS
            // **********************************

            const medicineIds = [

                ...new Set(

                    pendingRequests.map(

                        (request) =>
                            String(request.medicineId)

                    )

                )

            ];

            // **********************************
            // STEP 5: GET ELIGIBLE DEMO INVENTORY
            // **********************************

            const medicines =
                await Medicine.find({

                    _id: {
                        $in: medicineIds
                    },

                    verificationStatus: "Approved",

                    demoOnly: true,

                    withdrawnAt: null,

                    quantity: {
                        $gt: 0
                    },

                    expiryDate: {
                        $gt: today
                    },

                    reviewedBy: {
                        $ne: null
                    },

                    reviewedAt: {
                        $ne: null
                    }

                })
                .select(
                    "_id medicineName donorId " +
                    "quantity expiryDate storageLocation"
                )
                .lean();

            // Create medicine lookup map

            const medicineMap = new Map(

                medicines.map(

                    (medicine) => [

                        String(medicine._id),

                        medicine

                    ]

                )

            );

            // **********************************
            // STEP 6: COLLECT ORGANISATION IDS
            // **********************************

            const organizationIds = [

                ...new Set(

                    pendingRequests.flatMap(

                        (request) => [

                            String(request.donorId),

                            String(request.ngoId)

                        ]

                    )

                )

            ];

            // **********************************
            // STEP 7: GET VERIFIED ORGANISATIONS
            // **********************************

            const organizations =
                await User.find({

                    _id: {
                        $in: organizationIds
                    },

                    isVerified: true,

                    role: {
                        $in: ["donor", "ngo"]
                    }

                })
                .select(
                    "_id role organizationName isVerified"
                )
                .lean();

            // Create organisation lookup map

            const organizationMap = new Map(

                organizations.map(

                    (organization) => [

                        String(organization._id),

                        organization

                    ]

                )

            );

            // **********************************
            // STEP 8: BUILD VALID ML CANDIDATES
            // **********************************

            const candidates = [];

            const candidateMap = new Map();

            for (const request of pendingRequests) {

                const medicine =
                    medicineMap.get(
                        String(request.medicineId)
                    );

                const donor =
                    organizationMap.get(
                        String(request.donorId)
                    );

                const ngo =
                    organizationMap.get(
                        String(request.ngoId)
                    );

                // Skip missing or ineligible records

                if (!medicine || !donor || !ngo) {

                    continue;

                }

                // Ensure correct organisation roles

                if (
                    donor.role !== "donor" ||
                    ngo.role !== "ngo"
                ) {

                    continue;

                }

                // Ensure medicine belongs to donor

                if (
                    String(medicine.donorId) !==
                    String(request.donorId)
                ) {

                    continue;

                }

                // Validate requested quantity

                if (

                    !Number.isSafeInteger(
                        request.requestedQuantity
                    ) ||

                    request.requestedQuantity < 1 ||

                    request.requestedQuantity >
                        MAX_ML_QUANTITY

                ) {

                    continue;

                }

                // Validate available quantity

                if (

                    !Number.isSafeInteger(
                        medicine.quantity
                    ) ||

                    medicine.quantity < 1 ||

                    medicine.quantity >
                        MAX_ML_QUANTITY

                ) {

                    continue;

                }

                // Ensure sufficient inventory

                if (
                    medicine.quantity <
                    request.requestedQuantity
                ) {

                    continue;

                }

                // Validate request creation date

                const createdAt =
                    new Date(request.createdAt);

                if (
                    Number.isNaN(createdAt.getTime())
                ) {

                    continue;

                }

                // Build FastAPI-compatible candidate

                const candidate = {

                    request_id:
                        String(request._id),

                    medicine_id:
                        String(medicine._id),

                    requested_quantity:
                        request.requestedQuantity,

                    available_quantity:
                        medicine.quantity,

                    created_at:
                        createdAt.toISOString()

                };

                candidates.push(candidate);

                // Store trusted dashboard information

                const candidateKey =
                    `${candidate.request_id}:${candidate.medicine_id}`;

                candidateMap.set(candidateKey, {

                    candidate,

                    medicine,

                    donor,

                    ngo

                });

            }

            // **********************************
            // STEP 9: HANDLE NO VALID CANDIDATES
            // **********************************

            if (candidates.length === 0) {

                return res.json({

                    success: true,

                    algorithm: "Quantity Fit + FIFO",

                    total_candidates: 0,

                    total_matches: 0,

                    scanned_requests:
                        pendingRequests.length,

                    has_more_requests:
                        hasMoreRequests,

                    matches: [],

                    demo_only: true,

                    message:
                        "No eligible synthetic matching candidates found " +
                        "among the scanned requests."

                });

            }

            // **********************************
            // STEP 10: SEND DATA TO FASTAPI
            // **********************************

            let result;

            try {

                result = await callMLService(

                    "/match",

                    "POST",

                    {
                        candidates
                    }

                );

            } catch (error) {

                console.error(

                    "Matching service error:",

                    error.name

                );

                return res.status(503).json({

                    success: false,

                    message:
                        "ML matching service is temporarily unavailable."

                });

            }

            // Validate ML response

            if (

                result.status !== 200 ||

                !result.data ||

                result.data.success !== true ||

                result.data.demo_only !== true ||

                !Array.isArray(result.data.matches)

            ) {

                return res.status(502).json({

                    success: false,

                    message:
                        "Invalid response from ML matching service."

                });

            }

            // **********************************
            // STEP 11: VALIDATE RECOMMENDATIONS
            // **********************************

            const matches = [];

            const seenMatches = new Set();

            for (const match of result.data.matches) {

                if (!match || typeof match !== "object") {

                    continue;

                }

                const candidateKey =
                    `${match.request_id}:${match.medicine_id}`;

                const original =
                    candidateMap.get(candidateKey);

                // Reject unexpected or duplicate pairs

                if (

                    !original ||

                    seenMatches.has(candidateKey)

                ) {

                    continue;

                }

                // Verify suggested quantity

                if (

                    match.suggested_quantity !==
                        original.candidate.requested_quantity ||

                    match.suggested_quantity >
                        original.candidate.available_quantity

                ) {

                    continue;

                }

                seenMatches.add(candidateKey);

                // Use trusted database information
                // for the final dashboard response

                matches.push({

                    request_id:
                        original.candidate.request_id,

                    medicine_id:
                        original.candidate.medicine_id,

                    medicine_name:
                        original.medicine.medicineName,

                    donor_organization:
                        original.donor.organizationName,

                    ngo_organization:
                        original.ngo.organizationName,

                    storage_location:
                        original.medicine.storageLocation,

                    requested_quantity:
                        original.candidate.requested_quantity,

                    available_quantity:
                        original.candidate.available_quantity,

                    suggested_quantity:
                        match.suggested_quantity,

                    quantity_match:
                        "FULL",

                    expiry_date:
                        original.medicine.expiryDate,

                    created_at:
                        original.candidate.created_at,

                    status:
                        "Recommendation Only"

                });

            }

            // Reapply deterministic FIFO ordering

            matches.sort((a, b) => {

                const dateDifference =

                    new Date(a.created_at).getTime() -

                    new Date(b.created_at).getTime();

                return (

                    dateDifference ||

                    a.request_id.localeCompare(
                        b.request_id
                    ) ||

                    a.medicine_id.localeCompare(
                        b.medicine_id
                    )

                );

            });

            // Assign ranks

            matches.forEach((match, index) => {

                match.rank = index + 1;

            });

            // **********************************
            // STEP 12: RETURN MATCHING RESULTS
            // **********************************

            return res.json({

                success: true,

                algorithm: "Quantity Fit + FIFO",

                total_candidates: candidates.length,

                total_matches: matches.length,

                scanned_requests:
                    pendingRequests.length,

                has_more_requests:
                    hasMoreRequests,

                matches,

                demo_only: true,

                notice:

                    "Synthetic recommendations only. " +

                    "Recommendations are based on a database " +

                    "snapshot and may become outdated. " +

                    "They do not reserve inventory, approve " +

                    "requests or establish medicine eligibility. " +

                    "Multiple recommendations may refer to " +

                    "the same available inventory. " +

                    "Separate authorized review and current " +

                    "inventory validation are required."

            });

        } catch (error) {

            console.error(

                "Database-backed matching error:",

                error.name

            );

            return res.status(500).json({

                success: false,

                message:
                    "Unable to generate matching recommendations."

            });

        }

    }

);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;