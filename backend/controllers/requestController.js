
// ==========================================
// MEDISHARE MEDICINE REQUEST CONTROLLER
// ==========================================

const mongoose = require("mongoose");

const MedicineRequest = require("../models/MedicineRequest");
const Medicine = require("../models/Medicine");
const User = require("../models/User");

// ==========================================
// IMPORT DEMO CONFIGURATION
// ==========================================

const {
    DEMO_DATABASE,
    isLocalDemoEnabled
} = require("../config/demoMode");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

class RequestError extends Error {

    constructor(status, message) {
        super(message);
        this.status = status;
    }

}

function sendError(res, status, message) {

    return res.status(status).json({
        success: false,
        message
    });

}

// ==========================================
// ERROR HANDLING
// ==========================================

function handleError(res, error) {

    if (error instanceof RequestError) {

        return sendError(
            res,
            error.status,
            error.message
        );

    }

    if (error.code === 11000) {

        return sendError(
            res,
            409,
            "A pending request already exists for this medicine."
        );

    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {

        return sendError(
            res,
            400,
            "Invalid medicine request details."
        );

    }

    console.error(
        "Medicine request controller error:",
        error.name
    );

    return sendError(
        res,
        500,
        "Internal server error."
    );

}

// ==========================================
// VALIDATE OBJECT ID
// ==========================================

function validateId(id, message) {

    if (!mongoose.isObjectIdOrHexString(id)) {

        throw new RequestError(
            400,
            message
        );

    }

}

// ==========================================
// VALIDATE REQUEST BODY
// ==========================================

function validateBody(body, allowedFields) {

    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {

        throw new RequestError(
            400,
            "Invalid request body."
        );

    }

    const invalidFields =
        Object.keys(body).filter(
            field => !allowedFields.includes(field)
        );

    if (invalidFields.length > 0) {

        throw new RequestError(
            400,
            "Request contains unauthorized or unsupported fields."
        );

    }

}

// ==========================================
// SYNTHETIC DEMO MODE VALIDATION
// ==========================================

function requireDemoMode() {

    // Verify active connection to the isolated
    // synthetic demonstration database.

    const correctDatabase =
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === DEMO_DATABASE;

    // Preserve local simulation restrictions.

    if (
        !isLocalDemoEnabled() ||
        !correctDatabase
    ) {

        throw new RequestError(
            403,
            "Synthetic medicine request mode is disabled."
        );

    }

}

// ==========================================
// GET CURRENT VERIFIED NGO ACCOUNT
// ==========================================

async function getVerifiedNgo(req) {

    if (!req.user) {

        throw new RequestError(
            401,
            "Authentication required."
        );

    }

    const user = await User.findById(req.user.id)
        .select(
            "_id role organizationName isVerified"
        )
        .lean();

    if (!user) {

        throw new RequestError(
            401,
            "User account no longer exists."
        );

    }

    if (user.role !== "ngo") {

        throw new RequestError(
            403,
            "Only NGOs can submit medicine requests."
        );

    }

    if (user.isVerified !== true) {

        throw new RequestError(
            403,
            "NGO verification is required."
        );

    }

    return user;

}

// ==========================================
// GET TODAY'S DATE
// ==========================================

function getToday() {

    const today = new Date();

    today.setUTCHours(0, 0, 0, 0);

    return today;

}

// ==========================================
// PAGINATION AND STATUS FILTER
// ==========================================

function getPagination(query) {

    const allowedFields = [
        "page",
        "limit",
        "status"
    ];

    if (
        Object.keys(query).some(
            key => !allowedFields.includes(key)
        )
    ) {

        throw new RequestError(
            400,
            "Unsupported query parameters."
        );

    }

    const pageValue =
        query.page ?? "1";

    const limitValue =
        query.limit ?? "10";

    if (
        typeof pageValue !== "string" ||
        typeof limitValue !== "string" ||
        !/^[1-9]\d*$/.test(pageValue) ||
        !/^[1-9]\d*$/.test(limitValue)
    ) {

        throw new RequestError(
            400,
            "Page and limit must be positive integers."
        );

    }

    const page = Number(pageValue);

    const limit = Number(limitValue);

    if (
        !Number.isSafeInteger(page) ||
        !Number.isSafeInteger(limit) ||
        page > 10000 ||
        limit > 50
    ) {

        throw new RequestError(
            400,
            "Invalid pagination values."
        );

    }

    const validStatuses = [
        "Pending",
        "Approved",
        "Rejected",
        "Cancelled",
        "Completed"
    ];

    const status = query.status;

    if (
        status !== undefined &&
        (
            typeof status !== "string" ||
            !validStatuses.includes(status)
        )
    ) {

        throw new RequestError(
            400,
            "Invalid medicine request status."
        );

    }

    return {
        page,
        limit,
        skip: (page - 1) * limit,
        status
    };

}

// ==========================================
// PAGINATED REQUEST RETRIEVAL
// ==========================================

async function getRequestList(
    baseFilter,
    query
) {

    const {
        page,
        limit,
        skip,
        status
    } = getPagination(query);

    const filter = {
        ...baseFilter
    };

    if (status !== undefined) {

        filter.status = status;

    }

    const [
        requests,
        totalRequests
    ] = await Promise.all([

        MedicineRequest.find(filter)

            .sort({
                createdAt: -1,
                _id: -1
            })

            .skip(skip)

            .limit(limit)

            .maxTimeMS(5000)

            .lean(),

        MedicineRequest.countDocuments(filter)

            .maxTimeMS(5000)

    ]);

    return {

        success: true,

        count: requests.length,

        requests,

        pagination: {

            page,

            limit,

            totalRequests,

            totalPages:
                Math.ceil(totalRequests / limit)

        }

    };

}

// ==========================================
// 1. CREATE MEDICINE REQUEST
// POST /api/requests
// ==========================================

const createRequest = async (req, res) => {

    try {

        // ==================================
        // VALIDATE SYNTHETIC DEMO MODE
        // ==================================

        requireDemoMode();

        // ==================================
        // CHECK VERIFIED NGO ACCOUNT
        // ==================================

        const ngo =
            await getVerifiedNgo(req);

        // ==================================
        // VALIDATE PERMITTED REQUEST FIELDS
        // ==================================

        validateBody(req.body, [
            "medicineId",
            "requestedQuantity",
            "purpose"
        ]);

        const {
            medicineId,
            requestedQuantity,
            purpose
        } = req.body;

        // ==================================
        // VALIDATE MEDICINE ID
        // ==================================

        validateId(
            medicineId,
            "Invalid medicine ID."
        );

        // ==================================
        // VALIDATE REQUESTED QUANTITY
        // ==================================

        if (
            !Number.isSafeInteger(
                requestedQuantity
            ) ||
            requestedQuantity < 1
        ) {

            return sendError(
                res,
                400,
                "Requested quantity must be a positive whole number."
            );

        }

        // ==================================
        // VALIDATE REQUEST PURPOSE
        // ==================================

        if (
            typeof purpose !== "string" ||
            purpose.trim().length === 0 ||
            purpose.trim().length > 500
        ) {

            return sendError(
                res,
                400,
                "Purpose is required and must not exceed 500 characters."
            );

        }

        // ==================================
        // FIND APPROVED SYNTHETIC INVENTORY
        // ==================================

        const medicine = await Medicine.findOne({

            _id: medicineId,

            demoOnly: true,

            verificationStatus: "Approved",

            withdrawnAt: null,

            expiryDate: {
                $gt: getToday()
            }

        }).lean();

        if (!medicine) {

            return sendError(
                res,
                404,
                "Approved available medicine not found."
            );

        }

        // ==================================
        // CHECK AVAILABLE STOCK
        // ==================================

        if (
            medicine.quantity <
            requestedQuantity
        ) {

            return sendError(
                res,
                400,
                "Requested quantity exceeds available stock."
            );

        }

        // ==================================
        // VALIDATE MEDICINE OWNERSHIP
        // ==================================

        if (
            !mongoose.isObjectIdOrHexString(
                medicine.donorId
            )
        ) {

            return sendError(
                res,
                409,
                "Medicine ownership has not been established."
            );

        }

        // ==================================
        // CHECK DONOR VERIFICATION
        // ==================================

        const donor = await User.findOne({

            _id: medicine.donorId,

            role: "donor",

            isVerified: true

        })

            .select("_id organizationName")

            .lean();

        if (!donor) {

            return sendError(
                res,
                409,
                "The donor organisation is not currently verified."
            );

        }

        // ==================================
        // PREVENT DUPLICATE PENDING REQUESTS
        // ==================================

        const existingRequest =
            await MedicineRequest.findOne({

                medicineId: medicine._id,

                ngoId: ngo._id,

                status: "Pending"

            }).select("_id");

        if (existingRequest) {

            return sendError(
                res,
                409,
                "A pending request already exists for this medicine."
            );

        }

        // ==================================
        // CREATE SYNTHETIC MEDICINE REQUEST
        // ==================================

        const request = new MedicineRequest({

            medicineId:
                medicine._id,

            medicineName:
                medicine.medicineName,

            donorId:
                donor._id,

            donorOrganization:
                donor.organizationName,

            ngoId:
                ngo._id,

            ngoOrganization:
                ngo.organizationName,

            requestedQuantity,

            purpose:
                purpose.trim(),

            status:
                "Pending",

            demoOnly:
                true

        });

        // ==================================
        // SAVE REQUEST
        // ==================================

        const savedRequest =
            await request.save();

        // ==================================
        // RETURN SUCCESS RESPONSE
        // ==================================

        return res.status(201).json({

            success: true,

            message:
                "Medicine request submitted successfully!",

            request:
                savedRequest,

            stockReserved:
                false

        });

    } catch (error) {

        return handleError(res, error);

    }

};

// ==========================================
// 2. GET NGO'S OWN REQUESTS
// GET /api/requests/my-requests
// ==========================================

const getMyRequests = async (req, res) => {

    try {

        // Only retrieve requests belonging
        // to the authenticated NGO.

        const result =
            await getRequestList(

                {
                    ngoId: req.user.id
                },

                req.query

            );

        return res.status(200).json(result);

    } catch (error) {

        return handleError(res, error);

    }

};

// ==========================================
// 3. GET DONOR'S INCOMING REQUESTS
// GET /api/requests/incoming
// ==========================================

const getIncomingRequests = async (req, res) => {

    try {

        // Only retrieve requests associated
        // with the authenticated donor.

        const result =
            await getRequestList(

                {
                    donorId: req.user.id
                },

                req.query

            );

        return res.status(200).json(result);

    } catch (error) {

        return handleError(res, error);

    }

};

// ==========================================
// 4. GET ALL REQUESTS — ADMIN
// GET /api/requests
// ==========================================

const getAllRequests = async (req, res) => {

    try {

        // Administrator authorization
        // is enforced by requestRoutes.js.

        const result =
            await getRequestList(
                {},
                req.query
            );

        return res.status(200).json(result);

    } catch (error) {

        return handleError(res, error);

    }

};

// ==========================================
// 5. GET INDIVIDUAL REQUEST
// GET /api/requests/:id
// ==========================================

const getRequestById = async (req, res) => {

    try {

        // ==================================
        // VALIDATE REQUEST ID
        // ==================================

        validateId(
            req.params.id,
            "Invalid medicine request ID."
        );

        const filter = {
            _id: req.params.id
        };

        // ==================================
        // ROLE-BASED OWNERSHIP FILTER
        // ==================================

        if (req.user.role === "ngo") {

            // NGO can only see its own requests.

            filter.ngoId = req.user.id;

        } else if (req.user.role === "donor") {

            // Donor can only see requests
            // associated with its own inventory.

            filter.donorId = req.user.id;

        } else if (req.user.role !== "admin") {

            return sendError(
                res,
                403,
                "Access denied."
            );

        }

        // ==================================
        // RETRIEVE MEDICINE REQUEST
        // ==================================

        const request =
            await MedicineRequest.findOne(filter)
                .lean();

        if (!request) {

            return sendError(
                res,
                404,
                "Medicine request not found."
            );

        }

        return res.status(200).json({

            success: true,

            request

        });

    } catch (error) {

        return handleError(res, error);

    }

};

// ==========================================
// 6. CANCEL MEDICINE REQUEST
// PATCH /api/requests/:id/cancel
// ==========================================

const cancelRequest = async (req, res) => {

    try {

        // ==================================
        // VALIDATE REQUEST ID
        // ==================================

        validateId(
            req.params.id,
            "Invalid medicine request ID."
        );

        // ==================================
        // VALIDATE REQUEST BODY
        // ==================================

        validateBody(
            req.body ?? {},
            ["reason"]
        );

        let reason = null;

        // ==================================
        // VALIDATE CANCELLATION REASON
        // ==================================

        if (req.body?.reason !== undefined) {

            if (
                typeof req.body.reason !== "string" ||
                req.body.reason.trim().length === 0 ||
                req.body.reason.trim().length > 500
            ) {

                return sendError(
                    res,
                    400,
                    "Invalid cancellation reason."
                );

            }

            reason =
                req.body.reason.trim();

        }

        // ==================================
        // CANCEL OWN PENDING REQUEST
        // ==================================

        // Only the owning NGO can cancel
        // its own pending request.

        // Pending requests have not reserved
        // inventory, so no stock restoration
        // is required here.

        const request =
            await MedicineRequest.findOneAndUpdate(

                {

                    _id: req.params.id,

                    ngoId: req.user.id,

                    status: "Pending"

                },

                {

                    $set: {

                        status:
                            "Cancelled",

                        cancelledAt:
                            new Date(),

                        cancellationReason:
                            reason

                    }

                },

                {

                    new: true,

                    runValidators: true

                }

            );

        if (!request) {

            return sendError(
                res,
                404,
                "Cancellable medicine request not found."
            );

        }

        // ==================================
        // RETURN CANCELLATION RESPONSE
        // ==================================

        return res.status(200).json({

            success: true,

            message:
                "Medicine request cancelled successfully!",

            request

        });

    } catch (error) {

        return handleError(res, error);

    }

};

// ==========================================
// EXPORT ALL CONTROLLER FUNCTIONS
// ==========================================

module.exports = {

    createRequest,

    getMyRequests,

    getIncomingRequests,

    getAllRequests,

    getRequestById,

    cancelRequest

};
