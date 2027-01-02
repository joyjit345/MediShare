
// ==========================================
// MEDISHARE WORKFLOW CONTROLLER
// ==========================================

const mongoose = require("mongoose");

const User = require("../models/User");
const Medicine = require("../models/Medicine");
const MedicineRequest = require("../models/MedicineRequest");
const Transfer = require("../models/Transfer");
const WorkflowAudit = require("../models/WorkflowAudit");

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

// ==========================================
// ERROR HANDLING
// ==========================================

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
            message: "This workflow record already exists."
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

// ==========================================
// VALIDATE DATABASE ID
// ==========================================

function validateId(id) {

    if (!mongoose.isObjectIdOrHexString(id)) {

        throw new RequestError(
            400,
            "Invalid record ID."
        );

    }

}

// ==========================================
// GET TODAY'S UTC DATE
// ==========================================

function getToday() {

    const today = new Date();

    today.setUTCHours(0, 0, 0, 0);

    return today;

}

// ==========================================
// SYNTHETIC DEMO MODE VALIDATION
// ==========================================

function requireDemoMode() {

    const correctDatabase =
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === DEMO_DATABASE;

    if (
        !isLocalDemoEnabled() ||
        !correctDatabase
    ) {

        throw new RequestError(
            403,
            "Synthetic workflow decisions are disabled."
        );

    }

}

// ==========================================
// VALIDATE ADMINISTRATIVE DECISION
// ==========================================

function validateDecision(req, reasonRequired) {

    // Administrator authorization

    if (!req.user || req.user.role !== "admin") {

        throw new RequestError(
            403,
            "Administrator access required."
        );

    }

    // Validate record ID

    validateId(req.params.id);

    // Validate simulation configuration
    // and active database isolation

    requireDemoMode();

    // Validate request body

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

    // Require explicit simulation acknowledgement

    if (req.body.demoAcknowledged !== true) {

        throw new RequestError(
            400,
            "Confirm that this is a synthetic demo operation."
        );

    }

    // Validate rejection or cancellation reason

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

// ==========================================
// RECHECK ADMINISTRATOR INSIDE TRANSACTION
// ==========================================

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

// ==========================================
// CHECK VERIFIED ORGANISATION
// ==========================================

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

// ==========================================
// CREATE TRANSACTIONAL AUDIT RECORD
// ==========================================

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

                        // Recheck administrator

                        const admin =
                            await getAdmin(req, session);

                        // Retrieve pending synthetic medicine

                        const medicine =
                            await Medicine.findOne({

                                _id: req.params.id,

                                demoOnly: true,

                                verificationStatus: "Pending",

                                withdrawnAt: null

                            }).session(session);

                        if (!medicine) {

                            throw new RequestError(
                                404,
                                "Pending demo medicine not found."
                            );

                        }

                        // Additional approval checks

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

                        // Update medicine review status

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

                        // Create audit log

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

// ==========================================
// APPROVE MEDICINE
// ==========================================

const approveMedicine =
    reviewMedicine("Approved");

// ==========================================
// REJECT MEDICINE
// ==========================================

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

                    // Recheck administrator

                    const admin =
                        await getAdmin(req, session);

                    // Retrieve pending synthetic request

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

                    // Validate requested quantity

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

                    // ==================================
                    // ATOMIC STOCK RESERVATION
                    // ==================================

                    // Prevent allocating more inventory
                    // than the currently available stock.

                    const medicineBefore =
                        await Medicine.findOneAndUpdate(

                            {

                                _id: request.medicineId,

                                donorId: request.donorId,

                                demoOnly: true,

                                verificationStatus: "Approved",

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

                    // ==================================
                    // APPROVE MEDICINE REQUEST
                    // ==================================

                    request.status =
                        "Approved";

                    request.reviewedBy =
                        admin._id;

                    request.reviewedAt =
                        new Date();

                    request.rejectionReason =
                        null;

                    await request.save({
                        session
                    });

                    // ==================================
                    // CREATE SIMULATED TRANSFER
                    // ==================================

                    const transfer = new Transfer({

                        requestId:
                            request._id,

                        medicineId:
                            request.medicineId,

                        medicineName:
                            request.medicineName,

                        donorId:
                            request.donorId,

                        donorOrganization:
                            request.donorOrganization,

                        ngoId:
                            request.ngoId,

                        ngoOrganization:
                            request.ngoOrganization,

                        quantity,

                        status:
                            "Reserved",

                        approvedBy:
                            admin._id,

                        demoOnly:
                            true

                    });

                    await transfer.save({
                        session
                    });

                    // ==================================
                    // CREATE AUDIT RECORD
                    // ==================================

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

                    // Recheck administrator

                    const admin =
                        await getAdmin(req, session);

                    // Find pending synthetic request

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

                    // Update request status

                    request.status =
                        "Rejected";

                    request.reviewedBy =
                        admin._id;

                    request.reviewedAt =
                        new Date();

                    request.rejectionReason =
                        reason;

                    await request.save({
                        session
                    });

                    // Create rejection audit log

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

                    // Recheck administrator

                    const admin =
                        await getAdmin(req, session);

                    // Find reserved synthetic transfer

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

                    // ==================================
                    // RECHECK BOTH ORGANISATIONS
                    // ==================================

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

                    // ==================================
                    // RECHECK SYNTHETIC MEDICINE
                    // ==================================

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

                    // ==================================
                    // FIND ASSOCIATED APPROVED REQUEST
                    // ==================================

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

                    // ==================================
                    // COMPLETE TRANSFER
                    // ==================================

                    transfer.status =
                        "Completed";

                    transfer.completedBy =
                        admin._id;

                    transfer.completedAt =
                        now;

                    await transfer.save({
                        session
                    });

                    // ==================================
                    // COMPLETE ASSOCIATED REQUEST
                    // ==================================

                    request.status =
                        "Completed";

                    request.completedAt =
                        now;

                    await request.save({
                        session
                    });

                    // Inventory was already reserved
                    // during request approval.
                    // Do not deduct stock again.

                    // ==================================
                    // CREATE COMPLETION AUDIT
                    // ==================================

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

                    // Recheck administrator

                    const admin =
                        await getAdmin(req, session);

                    // Find cancellable synthetic transfer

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

                    // ==================================
                    // FIND ASSOCIATED REQUEST
                    // ==================================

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

                    // ==================================
                    // VALIDATE RESERVED QUANTITY
                    // ==================================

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

                    // ==================================
                    // ATOMIC STOCK RESTORATION
                    // ==================================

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

                    // ==================================
                    // CANCEL TRANSFER
                    // ==================================

                    transfer.status =
                        "Cancelled";

                    transfer.cancelledBy =
                        admin._id;

                    transfer.cancelledAt =
                        now;

                    transfer.cancellationReason =
                        reason;

                    await transfer.save({
                        session
                    });

                    // ==================================
                    // CANCEL ASSOCIATED REQUEST
                    // ==================================

                    request.status =
                        "Cancelled";

                    request.cancelledAt =
                        now;

                    request.cancellationReason =
                        reason;

                    await request.save({
                        session
                    });

                    // Calculate restored inventory

                    const restoredQuantity =
                        medicineBefore.quantity +
                        transfer.quantity;

                    // ==================================
                    // CREATE CANCELLATION AUDIT
                    // ==================================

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

    // Validate permitted query parameters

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

    // Validate pagination input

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

    // Enforce pagination limits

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

        // ==================================
        // ROLE-BASED OWNERSHIP FILTER
        // ==================================

        if (req.user.role === "donor") {

            // Donor can see only own transfers.

            filter.donorId =
                req.user.id;

        } else if (req.user.role === "ngo") {

            // NGO can see only own transfers.

            filter.ngoId =
                req.user.id;

        } else if (req.user.role !== "admin") {

            throw new RequestError(
                403,
                "Access denied."
            );

        }

        // Administrator can see all
        // synthetic transfer records.

        const {
            page,
            limit,
            skip
        } = getPagination(req.query);

        // ==================================
        // RETRIEVE PAGINATED TRANSFERS
        // ==================================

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

        // ==================================
        // ADMINISTRATOR AUTHORIZATION
        // ==================================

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

        // ==================================
        // RETRIEVE SYNTHETIC AUDIT RECORDS
        // ==================================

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
// EXPORT ALL WORKFLOW CONTROLLER FUNCTIONS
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
