// ==========================================
// MEDISHARE MEDICINE REQUEST CONTROLLER
// ==========================================

const mongoose = require("mongoose");

const MedicineRequest =
    require("../models/MedicineRequest");

const Medicine = require("../models/Medicine");

const User = require("../models/User");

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
// DEVELOPMENT DEMO MODE
// ==========================================

function requireDemoMode() {

    if (
        process.env.NODE_ENV !== "development" ||
        process.env.MEDISHARE_DEMO_VERIFICATION !== "true"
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

        requireDemoMode();

        // Check NGO account

        const ngo =
            await getVerifiedNgo(req);

        // Validate permitted fields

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

        // Validate medicine ID

        validateId(
            medicineId,
            "Invalid medicine ID."
        );

        // Validate requested quantity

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

        // Validate purpose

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

        // Find eligible demo inventory

        const medicine = await Medicine.findOne({

            _id: medicineId,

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

        // Check available quantity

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

        // Ensure medicine has a donor owner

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

        // Check donor's current verification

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

        // Prevent duplicate requests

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

        // Create medicine request

        const request = new MedicineRequest({

            medicineId: medicine._id,

            medicineName:
                medicine.medicineName,

            donorId: donor._id,

            donorOrganization:
                donor.organizationName,

            ngoId: ngo._id,

            ngoOrganization:
                ngo.organizationName,

            requestedQuantity,

            purpose: purpose.trim(),

            status: "Pending",

            demoOnly: true

        });

        const savedRequest =
            await request.save();

        return res.status(201).json({

            success: true,

            message:
                "Medicine request submitted successfully!",

            request: savedRequest,

            stockReserved: false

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

const getIncomingRequests =
    async (req, res) => {

        try {

            const result =
                await getRequestList(

                    {
                        donorId: req.user.id
                    },

                    req.query

                );

            return res.status(200).json(
                result
            );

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

        validateId(
            req.params.id,
            "Invalid medicine request ID."
        );

        const filter = {

            _id: req.params.id

        };

        // NGO can see only own requests

        if (req.user.role === "ngo") {

            filter.ngoId = req.user.id;

        } else if (req.user.role === "donor") {

            // Donor can see only requests
            // associated with own inventory

            filter.donorId = req.user.id;

        } else if (req.user.role !== "admin") {

            return sendError(
                res,
                403,
                "Access denied."
            );

        }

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

        validateId(
            req.params.id,
            "Invalid medicine request ID."
        );

        validateBody(
            req.body ?? {},
            ["reason"]
        );

        let reason = null;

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

        // Only the owning NGO can cancel
        // its own pending request.

        const request =
            await MedicineRequest.findOneAndUpdate(

                {
                    _id: req.params.id,

                    ngoId: req.user.id,

                    status: "Pending"
                },

                {
                    $set: {

                        status: "Cancelled",

                        cancelledAt: new Date(),

                        cancellationReason: reason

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
// EXPORT CONTROLLER FUNCTIONS
// ==========================================

module.exports = {

    createRequest,

    getMyRequests,

    getIncomingRequests,

    getAllRequests,

    getRequestById,

    cancelRequest

};