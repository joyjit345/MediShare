// ==========================================
// MEDISHARE WORKFLOW CONTROLLER
// ==========================================

const mongoose = require("mongoose");

const User = require("../models/User");

const Medicine = require("../models/Medicine");

const MedicineRequest =
    require("../models/MedicineRequest");

const Transfer =
    require("../models/Transfer");

const WorkflowAudit =
    require("../models/WorkflowAudit");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

class RequestError extends Error {

    constructor(status, message) {

        super(message);

        this.status = status;

    }
}

function handleError(res, error) {

    if (error instanceof RequestError) {

        return res.status(error.status).json({

            success: false,

            message: error.message

        });

    }

    if (error.code === 11000) {

        return res.status(409).json({

            success: false,

            message:
                "This workflow record already exists."

        });

    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {

        return res.status(400).json({

            success: false,

            message: "Invalid workflow data."

        });

    }

    console.error(

        "Workflow controller error:",

        error.name

    );

    return res.status(500).json({

        success: false,

        message: "Internal server error."

    });
}

// Validate database ID

function validateId(id) {

    if (!mongoose.isObjectIdOrHexString(id)) {

        throw new RequestError(
            400,
            "Invalid record ID."
        );

    }
}

// Today's UTC date

function getToday() {

    const today = new Date();

    today.setUTCHours(0, 0, 0, 0);

    return today;
}

// ==========================================
// VALIDATE DEMO ADMINISTRATIVE DECISION
// ==========================================

function validateDecision(req, reasonRequired) {

    if (!req.user || req.user.role !== "admin") {

        throw new RequestError(
            403,
            "Administrator access required."
        );

    }

    validateId(req.params.id);

    if (
        process.env.NODE_ENV !== "development" ||
        process.env.MEDISHARE_DEMO_VERIFICATION !== "true"
    ) {

        throw new RequestError(
            403,
            "Synthetic workflow decisions are disabled."
        );

    }

    if (
        !req.body ||
        typeof req.body !== "object" ||
        Array.isArray(req.body)
    ) {

        throw new RequestError(
            400,
            "Invalid request body."
        );

    }

    const allowedFields = reasonRequired

        ? ["demoAcknowledged", "reason"]

        : ["demoAcknowledged"];

    if (

        Object.keys(req.body).some(

            key => !allowedFields.includes(key)

        )

    ) {

        throw new RequestError(
            400,
            "Unsupported request fields."
        );

    }

    if (req.body.demoAcknowledged !== true) {

        throw new RequestError(
            400,
            "Confirm that this is a synthetic demo operation."
        );

    }

    if (reasonRequired) {

        if (
            typeof req.body.reason !== "string" ||
            req.body.reason.trim() === "" ||
            req.body.reason.trim().length > 500
        ) {

            throw new RequestError(
                400,
                "A reason of at most 500 characters is required."
            );

        }

        return req.body.reason.trim();

    }

    return null;
}

// Recheck administrator inside transaction

async function getAdmin(req, session) {

    const admin = await User.findOne({

        _id: req.user.id,

        role: "admin"

    })
        .select("_id role")
        .session(session);

    if (!admin) {

        throw new RequestError(
            403,
            "Administrator access required."
        );

    }

    return admin;
}

// Check verified organisation

async function getVerifiedParty(
    userId,
    role,
    session
) {

    const user = await User.findOne({

        _id: userId,

        role,

        isVerified: true

    })
        .select("_id organizationName role")
        .session(session);

    if (!user) {

        throw new RequestError(
            409,
            `${role} organisation is not currently verified.`
        );

    }

    return user;
}

// Create audit record inside transaction

async function createAudit(data, session) {

    const audit = new WorkflowAudit({

        ...data,

        demoOnly: true

    });

    await audit.save({
        session
    });

    return audit._id;
}

// ==========================================
// 1. MEDICINE REVIEW
// ==========================================

function reviewMedicine(decision) {

    return async (req, res) => {

        try {

            const reason = validateDecision(

                req,

                decision === "Rejected"

            );

            const result =
                await mongoose.connection.transaction(

                    async (session) => {

                        const admin =
                            await getAdmin(req, session);

                        const medicine =
                            await Medicine.findOne({

                                _id: req.params.id,

                                demoOnly: true,

                                verificationStatus:
                                    "Pending",

                                withdrawnAt: null

                            }).session(session);

                        if (!medicine) {

                            throw new RequestError(
                                404,
                                "Pending demo medicine not found."
                            );

                        }

                        if (decision === "Approved") {

                            await getVerifiedParty(
                                medicine.donorId,
                                "donor",
                                session
                            );

                            if (
                                medicine.expiryDate <=
                                getToday()
                            ) {

                                throw new RequestError(
                                    409,
                                    "Medicine expiry date is no longer eligible for demo review."
                                );

                            }

                            if (medicine.quantity < 1) {

                                throw new RequestError(
                                    409,
                                    "No available inventory."
                                );

                            }

                        }

                        medicine.verificationStatus =
                            decision;

                        medicine.reviewedBy =
                            admin._id;

                        medicine.reviewedAt =
                            new Date();

                        medicine.rejectionReason =
                            reason;

                        await medicine.save({
                            session
                        });

                        const auditId =
                            await createAudit({

                                actorId: admin._id,

                                action:
                                    decision === "Approved"
                                        ? "MEDICINE_APPROVED"
                                        : "MEDICINE_REJECTED",

                                medicineId: medicine._id,

                                previousStatus: "Pending",

                                newStatus: decision,

                                reason

                            }, session);

                        return {

                            medicine,

                            auditId,

                            demoOnly: true

                        };

                    }
                );

            return res.status(200).json({

                success: true,

                message:
                    `Medicine ${decision.toLowerCase()} successfully in demo mode!`,

                ...result

            });

        } catch (error) {

            return handleError(res, error);

        }
    };
}

const approveMedicine =
    reviewMedicine("Approved");

const rejectMedicine =
    reviewMedicine("Rejected");

// ==========================================
// 2. APPROVE REQUEST AND RESERVE STOCK
// ==========================================

const approveRequest = async (req, res) => {

    try {

        validateDecision(req, false);

        const result =
            await mongoose.connection.transaction(

                async (session) => {

                    const admin =
                        await getAdmin(req, session);

                    const request =
                        await MedicineRequest.findOne({

                            _id: req.params.id,

                            status: "Pending",

                            demoOnly: true

                        }).session(session);

                    if (!request) {

                        throw new RequestError(
                            404,
                            "Pending demo request not found."
                        );

                    }

                    // Check donor verification

                    await getVerifiedParty(
                        request.donorId,
                        "donor",
                        session
                    );

                    // Check NGO verification

                    await getVerifiedParty(
                        request.ngoId,
                        "ngo",
                        session
                    );

                    const quantity =
                        request.requestedQuantity;

                    if (
                        !Number.isSafeInteger(quantity) ||
                        quantity < 1
                    ) {

                        throw new RequestError(
                            409,
                            "Invalid requested quantity."
                        );

                    }

                    // Reserve inventory atomically.
                    // The quantity condition prevents
                    // allocating more stock than available.

                    const medicineBefore =
                        await Medicine.findOneAndUpdate(

                            {

                                _id: request.medicineId,

                                donorId: request.donorId,

                                demoOnly: true,

                                verificationStatus:
                                    "Approved",

                                reviewedBy: {
                                    $type: "objectId"
                                },

                                reviewedAt: {
                                    $type: "date"
                                },

                                withdrawnAt: null,

                                expiryDate: {
                                    $gt: getToday()
                                },

                                quantity: {
                                    $gte: quantity
                                }

                            },

                            {
                                $inc: {
                                    quantity: -quantity
                                }
                            },

                            {
                                new: false,

                                session
                            }

                        );

                    if (!medicineBefore) {

                        throw new RequestError(
                            409,
                            "Available approved stock is insufficient or no longer eligible."
                        );

                    }

                    const previousQuantity =
                        medicineBefore.quantity;

                    const newQuantity =
                        previousQuantity - quantity;

                    // Approve request

                    request.status = "Approved";

                    request.reviewedBy =
                        admin._id;

                    request.reviewedAt =
                        new Date();

                    request.rejectionReason =
                        null;

                    await request.save({
                        session
                    });

                    // Create simulated transfer

                    const transfer = new Transfer({

                        requestId: request._id,

                        medicineId: request.medicineId,

                        medicineName:
                            request.medicineName,

                        donorId: request.donorId,

                        donorOrganization:
                            request.donorOrganization,

                        ngoId: request.ngoId,

                        ngoOrganization:
                            request.ngoOrganization,

                        quantity,

                        status: "Reserved",

                        approvedBy: admin._id,

                        demoOnly: true

                    });

                    await transfer.save({
                        session
                    });

                    // Save audit record

                    const auditId =
                        await createAudit({

                            actorId: admin._id,

                            action: "REQUEST_APPROVED",

                            medicineId: request.medicineId,

                            requestId: request._id,

                            transferId: transfer._id,

                            previousStatus: "Pending",

                            newStatus: "Approved",

                            previousQuantity,

                            newQuantity

                        }, session);

                    return {

                        request,

                        transfer,

                        availableQuantity: newQuantity,

                        auditId,

                        demoOnly: true

                    };

                }
            );

        return res.status(200).json({

            success: true,

            message:
                "Demo request approved and stock reserved successfully!",

            ...result

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 3. REJECT MEDICINE REQUEST
// ==========================================

const rejectRequest = async (req, res) => {

    try {

        const reason =
            validateDecision(req, true);

        const result =
            await mongoose.connection.transaction(

                async (session) => {

                    const admin =
                        await getAdmin(req, session);

                    const request =
                        await MedicineRequest.findOne({

                            _id: req.params.id,

                            status: "Pending",

                            demoOnly: true

                        }).session(session);

                    if (!request) {

                        throw new RequestError(
                            404,
                            "Pending demo request not found."
                        );

                    }

                    request.status = "Rejected";

                    request.reviewedBy =
                        admin._id;

                    request.reviewedAt =
                        new Date();

                    request.rejectionReason =
                        reason;

                    await request.save({
                        session
                    });

                    const auditId =
                        await createAudit({

                            actorId: admin._id,

                            action: "REQUEST_REJECTED",

                            medicineId: request.medicineId,

                            requestId: request._id,

                            previousStatus: "Pending",

                            newStatus: "Rejected",

                            reason

                        }, session);

                    return {

                        request,

                        auditId,

                        demoOnly: true

                    };

                }
            );

        return res.status(200).json({

            success: true,

            message:
                "Medicine request rejected successfully!",

            ...result

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 4. COMPLETE SIMULATED TRANSFER
// ==========================================

const completeTransfer = async (req, res) => {

    try {

        validateDecision(req, false);

        const result =
            await mongoose.connection.transaction(

                async (session) => {

                    const admin =
                        await getAdmin(req, session);

                    const transfer =
                        await Transfer.findOne({

                            _id: req.params.id,

                            status: "Reserved",

                            demoOnly: true

                        }).session(session);

                    if (!transfer) {

                        throw new RequestError(
                            404,
                            "Reserved demo transfer not found."
                        );

                    }

                    // Recheck both organisations

                    await getVerifiedParty(
                        transfer.donorId,
                        "donor",
                        session
                    );

                    await getVerifiedParty(
                        transfer.ngoId,
                        "ngo",
                        session
                    );

                    // Recheck medicine eligibility

                    const medicine =
                        await Medicine.findOne({

                            _id: transfer.medicineId,

                            donorId: transfer.donorId,

                            demoOnly: true,

                            verificationStatus: "Approved",

                            withdrawnAt: null,

                            expiryDate: {
                                $gt: getToday()
                            }

                        }).session(session);

                    if (!medicine) {

                        throw new RequestError(
                            409,
                            "Medicine is no longer eligible for demo completion."
                        );

                    }

                    // Find associated approved request

                    const request =
                        await MedicineRequest.findOne({

                            _id: transfer.requestId,

                            medicineId: transfer.medicineId,

                            donorId: transfer.donorId,

                            ngoId: transfer.ngoId,

                            requestedQuantity:
                                transfer.quantity,

                            status: "Approved",

                            demoOnly: true

                        }).session(session);

                    if (!request) {

                        throw new RequestError(
                            409,
                            "Associated request status is invalid."
                        );

                    }

                    const now = new Date();

                    transfer.status = "Completed";

                    transfer.completedBy =
                        admin._id;

                    transfer.completedAt = now;

                    await transfer.save({
                        session
                    });

                    request.status = "Completed";

                    request.completedAt = now;

                    await request.save({
                        session
                    });

                    // Do not reduce stock again.
                    // It was already reserved.

                    const auditId =
                        await createAudit({

                            actorId: admin._id,

                            action: "TRANSFER_COMPLETED",

                            medicineId: transfer.medicineId,

                            requestId: request._id,

                            transferId: transfer._id,

                            previousStatus: "Reserved",

                            newStatus: "Completed"

                        }, session);

                    return {

                        transfer,

                        request,

                        auditId,

                        demoOnly: true

                    };

                }
            );

        return res.status(200).json({

            success: true,

            message:
                "Simulated transfer completed successfully!",

            ...result

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 5. CANCEL TRANSFER AND RESTORE STOCK
// ==========================================

const cancelTransfer = async (req, res) => {

    try {

        const reason =
            validateDecision(req, true);

        const result =
            await mongoose.connection.transaction(

                async (session) => {

                    const admin =
                        await getAdmin(req, session);

                    const transfer =
                        await Transfer.findOne({

                            _id: req.params.id,

                            status: "Reserved",

                            demoOnly: true

                        }).session(session);

                    if (!transfer) {

                        throw new RequestError(
                            404,
                            "Cancellable demo transfer not found."
                        );

                    }

                    const request =
                        await MedicineRequest.findOne({

                            _id: transfer.requestId,

                            medicineId: transfer.medicineId,

                            donorId: transfer.donorId,

                            ngoId: transfer.ngoId,

                            requestedQuantity:
                                transfer.quantity,

                            status: "Approved",

                            demoOnly: true

                        }).session(session);

                    if (!request) {

                        throw new RequestError(
                            409,
                            "Associated request status is invalid."
                        );

                    }

                    if (
                        !Number.isSafeInteger(
                            transfer.quantity
                        ) ||
                        transfer.quantity < 1
                    ) {

                        throw new RequestError(
                            409,
                            "Invalid reserved quantity."
                        );

                    }

                    // Restore the previously reserved
                    // quantity to the inventory record.

                    const medicineBefore =
                        await Medicine.findOneAndUpdate(

                            {
                                _id: transfer.medicineId,

                                donorId: transfer.donorId,

                                demoOnly: true,

                                quantity: {
                                    $gte: 0,

                                    $lte:
                                        Number.MAX_SAFE_INTEGER -
                                        transfer.quantity
                                }
                            },

                            {
                                $inc: {
                                    quantity: transfer.quantity
                                }
                            },

                            {
                                new: false,

                                session
                            }

                        );

                    if (!medicineBefore) {

                        throw new RequestError(
                            409,
                            "Inventory restoration failed."
                        );

                    }

                    const now = new Date();

                    transfer.status = "Cancelled";

                    transfer.cancelledBy =
                        admin._id;

                    transfer.cancelledAt = now;

                    transfer.cancellationReason =
                        reason;

                    await transfer.save({
                        session
                    });

                    request.status = "Cancelled";

                    request.cancelledAt = now;

                    request.cancellationReason =
                        reason;

                    await request.save({
                        session
                    });

                    const restoredQuantity =
                        medicineBefore.quantity +
                        transfer.quantity;

                    const auditId =
                        await createAudit({

                            actorId: admin._id,

                            action: "TRANSFER_CANCELLED",

                            medicineId: transfer.medicineId,

                            requestId: request._id,

                            transferId: transfer._id,

                            previousStatus: "Reserved",

                            newStatus: "Cancelled",

                            previousQuantity:
                                medicineBefore.quantity,

                            newQuantity:
                                restoredQuantity,

                            reason

                        }, session);

                    return {

                        transfer,

                        request,

                        restoredStock: restoredQuantity,

                        auditId,

                        demoOnly: true

                    };

                }
            );

        return res.status(200).json({

            success: true,

            message:
                "Demo transfer cancelled and reserved stock restored!",

            ...result

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// PAGINATION HELPER
// ==========================================

function getPagination(query) {

    if (
        Object.keys(query).some(
            key => !["page", "limit"].includes(key)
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
            "Invalid pagination values."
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
            "Pagination limits exceeded."
        );

    }

    return {

        page,

        limit,

        skip: (page - 1) * limit

    };
}

// ==========================================
// 6. GET TRANSFER HISTORY
// ==========================================

const getTransfers = async (req, res) => {

    try {

        const filter = {
            demoOnly: true
        };

        if (req.user.role === "donor") {

            filter.donorId = req.user.id;

        } else if (req.user.role === "ngo") {

            filter.ngoId = req.user.id;

        } else if (req.user.role !== "admin") {

            throw new RequestError(
                403,
                "Access denied."
            );

        }

        const {
            page,
            limit,
            skip
        } = getPagination(req.query);

        const [

            transfers,

            totalTransfers

        ] = await Promise.all([

            Transfer.find(filter)
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .maxTimeMS(5000)
                .lean(),

            Transfer.countDocuments(filter)
                .maxTimeMS(5000)

        ]);

        return res.status(200).json({

            success: true,

            count: transfers.length,

            transfers,

            pagination: {

                page,

                limit,

                totalTransfers,

                totalPages:
                    Math.ceil(totalTransfers / limit)

            }

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 7. GET WORKFLOW AUDIT HISTORY
// ==========================================

const getWorkflowAudits = async (req, res) => {

    try {

        if (req.user.role !== "admin") {

            throw new RequestError(
                403,
                "Administrator access required."
            );

        }

        const {
            page,
            limit,
            skip
        } = getPagination(req.query);

        const [

            auditLogs,

            totalLogs

        ] = await Promise.all([

            WorkflowAudit.find({
                demoOnly: true
            })
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .maxTimeMS(5000)
                .lean(),

            WorkflowAudit.countDocuments({
                demoOnly: true
            }).maxTimeMS(5000)

        ]);

        return res.status(200).json({

            success: true,

            auditLogs,

            pagination: {

                page,

                limit,

                totalLogs,

                totalPages:
                    Math.ceil(totalLogs / limit)

            }

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// EXPORT FUNCTIONS
// ==========================================

module.exports = {

    approveMedicine,

    rejectMedicine,

    approveRequest,

    rejectRequest,

    completeTransfer,

    cancelTransfer,

    getTransfers,

    getWorkflowAudits

};