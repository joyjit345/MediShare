
// ==========================================
// MEDISHARE VERIFICATION CONTROLLER
// ==========================================

const mongoose = require("mongoose");

const Verification = require("../models/Verification");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");

// ==========================================
// IMPORT DEMO CONFIGURATION
// ==========================================

const {
    DEMO_DATABASE,
    isLocalDemoEnabled
} = require("../config/demoMode");

// ==========================================
// CONSTANTS
// ==========================================

const organizationTypes = [
    "Pharmacy",
    "Hospital",
    "NGO",
    "Healthcare Foundation",
    "Other"
];

const verificationStatuses = [
    "Pending",
    "Approved",
    "Rejected",
    "Revoked"
];

const safeStatusFields = [
    "_id",
    "organizationName",
    "organizationType",
    "registrationNumber",
    "status",
    "reviewedAt",
    "rejectionReason",
    "revokedAt",
    "revocationReason",
    "createdAt",
    "updatedAt"
].join(" ");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function sendError(res, status, message) {
    return res.status(status).json({
        success: false,
        message
    });
}

class RequestError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// ==========================================
// ERROR HANDLING
// ==========================================

function handleError(res, error, context) {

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
            "An active verification application already exists."
        );
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return sendError(
            res,
            400,
            "Invalid verification application details."
        );
    }

    console.error(context, error.name);

    return sendError(
        res,
        500,
        "Internal server error."
    );
}

// ==========================================
// ROLE VALIDATION
// ==========================================

function checkRole(req, allowedRoles) {

    if (!req.user) {
        throw new RequestError(
            401,
            "Authentication required."
        );
    }

    if (!allowedRoles.includes(req.user.role)) {
        throw new RequestError(
            403,
            allowedRoles.length === 1 &&
            allowedRoles[0] === "admin"
                ? "Administrator access required."
                : "Access denied."
        );
    }

    if (!mongoose.isObjectIdOrHexString(req.user.id)) {
        throw new RequestError(
            401,
            "Invalid authenticated user."
        );
    }
}

// ==========================================
// QUERY VALIDATION
// ==========================================

function validateQuery(req, allowedFields) {

    const invalidFields = Object.keys(req.query).filter(
        field => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
        throw new RequestError(
            400,
            "Unsupported query parameters."
        );
    }
}

// ==========================================
// REQUEST BODY VALIDATION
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

    const invalidFields = Object.keys(body).filter(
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
// APPLICATION ID VALIDATION
// ==========================================

function validateApplicationId(id) {

    if (!mongoose.isObjectIdOrHexString(id)) {
        throw new RequestError(
            400,
            "Invalid verification application ID."
        );
    }
}

// ==========================================
// PAGINATION
// ==========================================

function getPagination(query) {

    const pageValue = query.page ?? "1";
    const limitValue = query.limit ?? "10";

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
            "Pagination values exceed allowed limits."
        );
    }

    return {
        page,
        limit,
        skip: (page - 1) * limit
    };
}

// ==========================================
// REASON VALIDATION
// ==========================================

function validateReason(reason) {

    if (
        typeof reason !== "string" ||
        reason.trim().length === 0 ||
        reason.trim().length > 500
    ) {
        throw new RequestError(
            400,
            "Reason is required and must not exceed 500 characters."
        );
    }

    return reason.trim();
}

// ==========================================
// SYNTHETIC DEMO MODE VALIDATION
// ==========================================

function requireDemoMode() {

    // Ensure the database connection is active
    // and points to the isolated demo database.

    const correctDatabase =
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === DEMO_DATABASE;

    // Administrative verification decisions
    // remain restricted to the local simulation.

    if (
        !isLocalDemoEnabled() ||
        !correctDatabase
    ) {
        throw new RequestError(
            403,
            "Demo verification decisions are disabled."
        );
    }
}

// ==========================================
// 1. APPLY FOR VERIFICATION
// POST /api/verifications/apply
// ==========================================

const applyForVerification = async (req, res) => {

    try {

        checkRole(req, ["donor", "ngo"]);

        validateBody(req.body, [
            "organizationName",
            "organizationType",
            "registrationNumber",
            "officialEmail",
            "contactNumber",
            "address"
        ]);

        const {
            organizationName,
            organizationType,
            registrationNumber,
            officialEmail,
            contactNumber,
            address
        } = req.body;

        const requiredFields = [
            organizationName,
            organizationType,
            registrationNumber,
            officialEmail,
            contactNumber,
            address
        ];

        // Validate required fields

        if (
            requiredFields.some(
                field =>
                    typeof field !== "string" ||
                    field.trim() === ""
            )
        ) {
            return sendError(
                res,
                400,
                "All organisation fields are required and must be strings."
            );
        }

        // Validate organisation type

        if (
            !organizationTypes.includes(
                organizationType.trim()
            )
        ) {
            return sendError(
                res,
                400,
                "Invalid organisation type."
            );
        }

        // Normalize official email

        const normalizedEmail =
            officialEmail.trim().toLowerCase();

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return sendError(
                res,
                400,
                "Please provide a valid official email address."
            );
        }

        // Validate contact number

        const phoneRegex = /^\+?[0-9]{7,15}$/;

        if (!phoneRegex.test(contactNumber.trim())) {
            return sendError(
                res,
                400,
                "Please provide a valid contact number."
            );
        }

        // Retrieve current user

        const user = await User.findById(req.user.id)
            .select(
                "_id role isVerified organizationName"
            );

        if (!user) {
            return sendError(
                res,
                401,
                "User account no longer exists."
            );
        }

        // Recheck account role

        if (!["donor", "ngo"].includes(user.role)) {
            return sendError(
                res,
                403,
                "Access denied."
            );
        }

        // Prevent duplicate verification

        if (user.isVerified === true) {
            return sendError(
                res,
                409,
                "Your organisation is already verified."
            );
        }

        // Verify organisation name

        if (
            organizationName.trim().toLowerCase() !==
            user.organizationName.trim().toLowerCase()
        ) {
            return sendError(
                res,
                400,
                "Organisation name must match your registered organisation."
            );
        }

        // Check for active applications

        const existingApplication =
            await Verification.findOne({
                userId: user._id,
                status: {
                    $in: ["Pending", "Approved"]
                }
            }).select("_id status");

        if (existingApplication) {
            return res.status(409).json({
                success: false,
                message:
                    "An active verification application already exists.",
                status: existingApplication.status
            });
        }

        // Create verification application

        const application = new Verification({

            userId: user._id,

            organizationName:
                user.organizationName,

            organizationType:
                organizationType.trim(),

            registrationNumber:
                registrationNumber.trim(),

            officialEmail:
                normalizedEmail,

            contactNumber:
                contactNumber.trim(),

            address:
                address.trim(),

            documents: [],

            status: "Pending"
        });

        const savedApplication =
            await application.save();

        // Return application information

        return res.status(201).json({

            success: true,

            message:
                "Verification application submitted successfully!",

            application: {

                id: savedApplication._id,

                organizationName:
                    savedApplication.organizationName,

                organizationType:
                    savedApplication.organizationType,

                status:
                    savedApplication.status,

                createdAt:
                    savedApplication.createdAt
            }
        });

    } catch (error) {

        return handleError(
            res,
            error,
            "Verification application error:"
        );
    }
};

// ==========================================
// 2. GET MY VERIFICATION STATUS
// GET /api/verifications/my-status
// ==========================================

const getMyVerificationStatus = async (req, res) => {

    try {

        checkRole(req, ["donor", "ngo"]);

        validateQuery(req, [
            "page",
            "limit"
        ]);

        const {
            page,
            limit,
            skip
        } = getPagination(req.query);

        // Retrieve authenticated user

        const user = await User.findById(req.user.id)
            .select(
                "_id role organizationName isVerified"
            )
            .lean();

        if (!user) {
            return sendError(
                res,
                401,
                "User account no longer exists."
            );
        }

        if (!["donor", "ngo"].includes(user.role)) {
            return sendError(
                res,
                403,
                "Access denied."
            );
        }

        // Only retrieve user's own applications

        const filter = {
            userId: user._id
        };

        const [
            latestApplication,
            applications,
            totalApplications
        ] = await Promise.all([

            Verification.findOne(filter)
                .select(safeStatusFields)
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .lean(),

            Verification.find(filter)
                .select(safeStatusFields)
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .lean(),

            Verification.countDocuments(filter)
        ]);

        return res.status(200).json({

            success: true,

            message:
                "Verification status retrieved successfully!",

            organizationName:
                user.organizationName,

            isVerified:
                user.isVerified,

            currentStatus: latestApplication
                ? latestApplication.status
                : "Not Applied",

            latestApplication:
                latestApplication || null,

            applications,

            pagination: {

                page,

                limit,

                totalApplications,

                totalPages:
                    Math.ceil(totalApplications / limit)
            }
        });

    } catch (error) {

        return handleError(
            res,
            error,
            "Verification status retrieval error:"
        );
    }
};

// ==========================================
// 3. ADMIN: GET ALL VERIFICATION APPLICATIONS
// GET /api/verifications
// ==========================================

const getAllVerifications = async (req, res) => {

    try {

        checkRole(req, ["admin"]);

        validateQuery(req, [
            "page",
            "limit",
            "status",
            "search",
            "organizationType"
        ]);

        const {
            page,
            limit,
            skip
        } = getPagination(req.query);

        const {
            status,
            search,
            organizationType
        } = req.query;

        const filter = {};

        // ==================================
        // FILTER BY STATUS
        // ==================================

        if (status !== undefined) {

            if (
                typeof status !== "string" ||
                !verificationStatuses.includes(status)
            ) {
                return sendError(
                    res,
                    400,
                    "Invalid verification status."
                );
            }

            filter.status = status;
        }

        // ==================================
        // FILTER BY ORGANISATION TYPE
        // ==================================

        if (organizationType !== undefined) {

            if (
                typeof organizationType !== "string" ||
                !organizationTypes.includes(
                    organizationType
                )
            ) {
                return sendError(
                    res,
                    400,
                    "Invalid organisation type."
                );
            }

            filter.organizationType =
                organizationType;
        }

        // ==================================
        // SEARCH APPLICATIONS
        // ==================================

        if (search !== undefined) {

            if (
                typeof search !== "string" ||
                search.length > 100
            ) {
                return sendError(
                    res,
                    400,
                    "Search must be a string of at most 100 characters."
                );
            }

            const searchValue = search.trim();

            if (searchValue !== "") {

                const escapedSearch =
                    searchValue.replace(
                        /[.*+?^${}()|[\]\\]/g,
                        "\\$&"
                    );

                const searchRegex =
                    new RegExp(escapedSearch, "i");

                filter.$or = [
                    {
                        organizationName: searchRegex
                    },
                    {
                        registrationNumber: searchRegex
                    }
                ];
            }
        }

        // Return only necessary fields

        const safeFields = [
            "_id",
            "userId",
            "organizationName",
            "organizationType",
            "registrationNumber",
            "status",
            "reviewedAt",
            "revokedAt",
            "createdAt",
            "updatedAt"
        ].join(" ");

        const [
            applications,
            totalApplications
        ] = await Promise.all([

            Verification.find(filter)
                .select(safeFields)
                .sort({
                    createdAt: -1,
                    _id: -1
                })
                .skip(skip)
                .limit(limit)
                .maxTimeMS(5000)
                .lean(),

            Verification.countDocuments(filter)
                .maxTimeMS(5000)
        ]);

        return res.status(200).json({

            success: true,

            message:
                "Verification applications retrieved successfully!",

            applications,

            pagination: {

                page,

                limit,

                totalApplications,

                totalPages:
                    Math.ceil(totalApplications / limit)
            }
        });

    } catch (error) {

        return handleError(
            res,
            error,
            "Administrator application retrieval error:"
        );
    }
};

// ==========================================
// 4. ADMIN: GET INDIVIDUAL APPLICATION
// GET /api/verifications/:id
// ==========================================

const getVerificationById = async (req, res) => {

    try {

        checkRole(req, ["admin"]);

        validateApplicationId(req.params.id);

        validateQuery(req, []);

        const safeFields = [

            "_id",
            "userId",
            "organizationName",
            "organizationType",
            "registrationNumber",
            "officialEmail",
            "contactNumber",
            "address",

            "documents.documentType",
            "documents.fileName",

            "status",
            "reviewedBy",
            "reviewedAt",
            "rejectionReason",

            "revokedBy",
            "revokedAt",
            "revocationReason",

            "createdAt",
            "updatedAt"

        ].join(" ");

        const application =
            await Verification.findById(req.params.id)

                .select(safeFields)

                .populate({
                    path: "userId",
                    select:
                        "_id name email role organizationName isVerified"
                })

                .populate({
                    path: "reviewedBy",
                    select: "_id name role"
                })

                .populate({
                    path: "revokedBy",
                    select: "_id name role"
                })

                .lean();

        if (!application) {
            return sendError(
                res,
                404,
                "Verification application not found."
            );
        }

        return res.status(200).json({

            success: true,

            message:
                "Verification application retrieved successfully!",

            application
        });

    } catch (error) {

        return handleError(
            res,
            error,
            "Individual verification retrieval error:"
        );
    }
};

// ==========================================
// 5. TRANSACTIONAL VERIFICATION DECISION
// Shared function for approve/reject/revoke
// ==========================================

async function processVerificationDecision(
    req,
    decision
) {

    // Validate administrator access

    checkRole(req, ["admin"]);

    // Validate synthetic demo configuration
    // and runtime database isolation

    requireDemoMode();

    // Validate application ID

    validateApplicationId(req.params.id);

    validateQuery(req, []);

    let reason = null;

    // ======================================
    // VALIDATE DECISION REQUEST
    // ======================================

    if (decision === "Approved") {

        validateBody(req.body, [
            "demoAcknowledged"
        ]);

        if (req.body.demoAcknowledged !== true) {

            throw new RequestError(
                400,
                "Confirm that this is a synthetic demo application."
            );
        }

    } else {

        validateBody(req.body, [
            "reason"
        ]);

        reason = validateReason(
            req.body.reason
        );
    }

    // ======================================
    // ALLOWED STATUS TRANSITIONS
    // ======================================

    const allowedTransitions = {

        Approved: "Pending",

        Rejected: "Pending",

        Revoked: "Approved"
    };

    // ======================================
    // AUDIT ACTION TYPES
    // ======================================

    const auditActions = {

        Approved: "VERIFICATION_APPROVED",

        Rejected: "VERIFICATION_REJECTED",

        Revoked: "VERIFICATION_REVOKED"
    };

    // ======================================
    // DATABASE TRANSACTION
    // ======================================

    return mongoose.connection.transaction(

        async (session) => {

            // ==================================
            // RECHECK ADMINISTRATOR ACCOUNT
            // ==================================

            const admin = await User.findById(
                req.user.id
            )
                .select("_id role")
                .session(session);

            if (!admin) {

                throw new RequestError(
                    401,
                    "User account no longer exists."
                );
            }

            if (admin.role !== "admin") {

                throw new RequestError(
                    403,
                    "Administrator access required."
                );
            }

            // ==================================
            // FIND VERIFICATION APPLICATION
            // ==================================

            const application =
                await Verification.findById(
                    req.params.id
                ).session(session);

            if (!application) {

                throw new RequestError(
                    404,
                    "Verification application not found."
                );
            }

            // ==================================
            // VALIDATE STATUS TRANSITION
            // ==================================

            const expectedStatus =
                allowedTransitions[decision];

            if (application.status !== expectedStatus) {

                throw new RequestError(
                    409,
                    `Only ${expectedStatus} applications can be changed to ${decision}.`
                );
            }

            // ==================================
            // FIND ORGANISATION USER
            // ==================================

            const user = await User.findById(
                application.userId
            )
                .select(
                    "_id role organizationName isVerified"
                )
                .session(session);

            if (!user) {

                throw new RequestError(
                    404,
                    "Organisation user account not found."
                );
            }

            // Validate organisation role

            if (!["donor", "ngo"].includes(user.role)) {

                throw new RequestError(
                    409,
                    "Invalid organisation account role."
                );
            }

            // ==================================
            // PREVENT SELF-REVIEW
            // ==================================

            if (user._id.equals(admin._id)) {

                throw new RequestError(
                    403,
                    "Self-review is not permitted."
                );
            }

            // ==================================
            // VALIDATE ORGANISATION IDENTITY
            // ==================================

            if (
                decision === "Approved" &&
                application.organizationName
                    .trim()
                    .toLowerCase() !==
                user.organizationName
                    .trim()
                    .toLowerCase()
            ) {

                throw new RequestError(
                    409,
                    "Organisation details no longer match the registered account."
                );
            }

            // ==================================
            // CAPTURE PREVIOUS VALUES
            // ==================================

            const previousStatus =
                application.status;

            const previousIsVerified =
                user.isVerified === true;

            // ==================================
            // VALIDATE ACCOUNT CONSISTENCY
            // ==================================

            if (
                previousIsVerified !==
                (previousStatus === "Approved")
            ) {

                throw new RequestError(
                    409,
                    "Account verification status is inconsistent. Administrative review is required."
                );
            }

            const now = new Date();

            // ==================================
            // APPROVE APPLICATION
            // ==================================

            if (decision === "Approved") {

                application.status =
                    "Approved";

                application.reviewedBy =
                    admin._id;

                application.reviewedAt =
                    now;

                application.rejectionReason =
                    null;

                application.revokedBy =
                    null;

                application.revokedAt =
                    null;

                application.revocationReason =
                    null;
            }

            // ==================================
            // REJECT APPLICATION
            // ==================================

            if (decision === "Rejected") {

                application.status =
                    "Rejected";

                application.reviewedBy =
                    admin._id;

                application.reviewedAt =
                    now;

                application.rejectionReason =
                    reason;

                application.revokedBy =
                    null;

                application.revokedAt =
                    null;

                application.revocationReason =
                    null;
            }

            // ==================================
            // REVOKE APPLICATION
            // ==================================

            if (decision === "Revoked") {

                application.status =
                    "Revoked";

                application.revokedBy =
                    admin._id;

                application.revokedAt =
                    now;

                application.revocationReason =
                    reason;

                // Preserve the original approval
                // reviewer and approval date.
            }

            // ==================================
            // DETERMINE NEW VERIFICATION STATUS
            // ==================================

            const newIsVerified =
                decision === "Approved";

            // ==================================
            // SAVE VERIFICATION APPLICATION
            // ==================================

            await application.save({
                session
            });

            // ==================================
            // UPDATE ASSOCIATED USER ACCOUNT
            // ==================================

            const userUpdate = await User.updateOne(

                {

                    _id: user._id,

                    role: user.role,

                    organizationName:
                        user.organizationName,

                    isVerified:
                        previousIsVerified
                },

                {
                    $set: {

                        isVerified:
                            newIsVerified
                    }
                },

                {
                    session,

                    runValidators: true
                }
            );

            // Prevent inconsistent account updates

            if (userUpdate.matchedCount !== 1) {

                throw new RequestError(
                    409,
                    "Organisation account changed during review."
                );
            }

            // ==================================
            // CREATE VERIFICATION AUDIT LOG
            // ==================================

            const auditLog = new AuditLog({

                actorId:
                    admin._id,

                actorRole:
                    "admin",

                action:
                    auditActions[decision],

                targetUserId:
                    user._id,

                verificationId:
                    application._id,

                previousStatus,

                newStatus:
                    decision,

                previousIsVerified,

                newIsVerified,

                reason,

                demoOnly:
                    true
            });

            // Save audit log in the same transaction

            await auditLog.save({
                session
            });

            // ==================================
            // RETURN TRANSACTION RESULT
            // ==================================

            return {

                application: {

                    id:
                        application._id,

                    organizationName:
                        application.organizationName,

                    status:
                        application.status,

                    reviewedBy:
                        application.reviewedBy,

                    reviewedAt:
                        application.reviewedAt,

                    rejectionReason:
                        application.rejectionReason,

                    revokedBy:
                        application.revokedBy,

                    revokedAt:
                        application.revokedAt,

                    revocationReason:
                        application.revocationReason
                },

                user: {

                    id:
                        user._id,

                    organizationName:
                        user.organizationName,

                    isVerified:
                        newIsVerified
                },

                auditLogId:
                    auditLog._id,

                demoOnly:
                    true
            };
        }
    );
}

// ==========================================
// 6. ADMIN: APPROVE APPLICATION
// PATCH /api/verifications/:id/approve
// ==========================================

const approveVerification = async (req, res) => {

    try {

        const result =
            await processVerificationDecision(
                req,
                "Approved"
            );

        return res.status(200).json({

            success: true,

            message:
                "Verification application approved successfully!",

            ...result
        });

    } catch (error) {

        return handleError(
            res,
            error,
            "Verification approval error:"
        );
    }
};

// ==========================================
// 7. ADMIN: REJECT APPLICATION
// PATCH /api/verifications/:id/reject
// ==========================================

const rejectVerification = async (req, res) => {

    try {

        const result =
            await processVerificationDecision(
                req,
                "Rejected"
            );

        return res.status(200).json({

            success: true,

            message:
                "Verification application rejected successfully!",

            ...result
        });

    } catch (error) {

        return handleError(
            res,
            error,
            "Verification rejection error:"
        );
    }
};

// ==========================================
// 8. ADMIN: REVOKE APPLICATION
// PATCH /api/verifications/:id/revoke
// ==========================================

const revokeVerification = async (req, res) => {

    try {

        const result =
            await processVerificationDecision(
                req,
                "Revoked"
            );

        return res.status(200).json({

            success: true,

            message:
                "Organisation verification revoked successfully!",

            ...result
        });

    } catch (error) {

        return handleError(
            res,
            error,
            "Verification revocation error:"
        );
    }
};

// ==========================================
// 9. ADMIN: GET APPLICATION AUDIT HISTORY
// GET /api/verifications/:id/audit
// ==========================================

const getVerificationAudit = async (req, res) => {

    try {

        checkRole(req, ["admin"]);

        validateApplicationId(req.params.id);

        validateQuery(req, [
            "page",
            "limit"
        ]);

        const {
            page,
            limit,
            skip
        } = getPagination(req.query);

        // Check whether application exists

        const application =
            await Verification.findById(
                req.params.id
            )
                .select("_id")
                .lean();

        if (!application) {

            return sendError(
                res,
                404,
                "Verification application not found."
            );
        }

        // Retrieve audit logs for this application

        const filter = {
            verificationId: application._id
        };

        const [
            auditLogs,
            totalLogs
        ] = await Promise.all([

            AuditLog.find(filter)

                .populate({
                    path: "actorId",
                    select: "_id name role"
                })

                .sort({
                    createdAt: -1,
                    _id: -1
                })

                .skip(skip)

                .limit(limit)

                .maxTimeMS(5000)

                .lean(),

            AuditLog.countDocuments(filter)
                .maxTimeMS(5000)
        ]);

        return res.status(200).json({

            success: true,

            message:
                "Verification audit history retrieved successfully!",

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

        return handleError(
            res,
            error,
            "Audit history retrieval error:"
        );
    }
};

// ==========================================
// EXPORT ALL CONTROLLER FUNCTIONS
// ==========================================

module.exports = {

    applyForVerification,

    getMyVerificationStatus,

    getAllVerifications,

    getVerificationById,

    approveVerification,

    rejectVerification,

    revokeVerification,

    getVerificationAudit
};
