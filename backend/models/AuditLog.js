const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
    {
        actorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        actorRole: {
            type: String,
            enum: ["admin"],
            required: true,
            immutable: true
        },

        action: {
            type: String,
            enum: [
                "VERIFICATION_APPROVED",
                "VERIFICATION_REJECTED",
                "VERIFICATION_REVOKED"
            ],
            required: true,
            immutable: true
        },

        targetUserId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        verificationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Verification",
            required: true,
            immutable: true
        },

        previousStatus: {
            type: String,
            enum: ["Pending", "Approved"],
            required: true,
            immutable: true
        },

        newStatus: {
            type: String,
            enum: ["Approved", "Rejected", "Revoked"],
            required: true,
            immutable: true
        },

        previousIsVerified: {
            type: Boolean,
            required: true,
            immutable: true
        },

        newIsVerified: {
            type: Boolean,
            required: true,
            immutable: true
        },

        reason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null,
            immutable: true
        },

        demoOnly: {
            type: Boolean,
            default: true,
            immutable: true
        }
    },
    {
        timestamps: {
            createdAt: true,
            updatedAt: false
        },
        versionKey: false
    }
);

// Indexes for efficient audit history retrieval

auditLogSchema.index({
    actorId: 1,
    createdAt: -1
});

auditLogSchema.index({
    targetUserId: 1,
    createdAt: -1
});

auditLogSchema.index({
    verificationId: 1,
    createdAt: -1
});

const AuditLog = mongoose.model(
    "AuditLog",
    auditLogSchema
);

module.exports = AuditLog;