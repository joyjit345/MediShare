
const mongoose = require("mongoose");

// ==========================================
// SUPPORTING DOCUMENT SCHEMA
// ==========================================

const documentSchema = new mongoose.Schema(
    {
        documentType: {
            type: String,
            enum: [
                "Registration Certificate",
                "Drug Licence",
                "NGO Registration",
                "Hospital Registration",
                "Other"
            ],
            required: true
        },

        fileName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 255
        },

        storageKey: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        }
    },
    {
        _id: false
    }
);

// ==========================================
// ORGANISATION VERIFICATION SCHEMA
// ==========================================

const verificationSchema = new mongoose.Schema(
    {
        // Reference to the applicant
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        // Organisation details
        organizationName: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 150
        },

        organizationType: {
            type: String,
            required: true,
            enum: [
                "Pharmacy",
                "Hospital",
                "NGO",
                "Healthcare Foundation",
                "Other"
            ]
        },

        registrationNumber: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        officialEmail: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 254,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Please provide a valid official email address."
            ]
        },

        contactNumber: {
            type: String,
            required: true,
            trim: true,
            match: [
                /^\+?[0-9]{7,15}$/,
                "Please provide a valid contact number."
            ]
        },

        address: {
            type: String,
            required: true,
            trim: true,
            minlength: 5,
            maxlength: 500
        },

        // Supporting document metadata
        documents: {
            type: [documentSchema],
            default: [],
            validate: {
                validator: function (documents) {
                    return documents.length <= 10;
                },
                message:
                    "A maximum of 10 documents is allowed."
            }
        },

        // Application status
        status: {
            type: String,
            enum: [
                "Pending",
                "Approved",
                "Rejected",
                "Revoked"
            ],
            default: "Pending",
            required: true
        },

        // Administrator who reviewed the application
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Review timestamp
        reviewedAt: {
            type: Date,
            default: null
        },

        // Reason for rejection
        rejectionReason: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: null
        },

        // Administrator who revoked verification
        revokedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        // Revocation timestamp
        revokedAt: {
            type: Date,
            default: null
        },

        // Reason for revocation
        revocationReason: {
            type: String,
            trim: true,
            maxlength: 1000,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// APPLICATION CONSISTENCY VALIDATION
// ==========================================

verificationSchema.pre("validate", function () {

    const reviewedStatuses = [
        "Approved",
        "Rejected",
        "Revoked"
    ];

    // Reviewed applications require reviewer details
    if (reviewedStatuses.includes(this.status)) {

        if (!this.reviewedBy) {
            this.invalidate(
                "reviewedBy",
                "Reviewer information is required."
            );
        }

        if (!this.reviewedAt) {
            this.invalidate(
                "reviewedAt",
                "Review date is required."
            );
        }
    }

    // Pending applications must not contain review details
    if (this.status === "Pending") {

        if (this.reviewedBy || this.reviewedAt) {
            this.invalidate(
                "status",
                "Pending applications cannot contain review details."
            );
        }
    }

    // Rejected applications require a reason
    if (
        this.status === "Rejected" &&
        !this.rejectionReason
    ) {
        this.invalidate(
            "rejectionReason",
            "A rejection reason is required."
        );
    }

    // Only rejected applications may have a rejection reason
    if (
        this.status !== "Rejected" &&
        this.rejectionReason
    ) {
        this.invalidate(
            "rejectionReason",
            "Rejection reason is only allowed for rejected applications."
        );
    }

    // Revoked applications require revocation details
    if (this.status === "Revoked") {

        if (!this.revokedBy) {
            this.invalidate(
                "revokedBy",
                "Revocation administrator is required."
            );
        }

        if (!this.revokedAt) {
            this.invalidate(
                "revokedAt",
                "Revocation date is required."
            );
        }

        if (!this.revocationReason) {
            this.invalidate(
                "revocationReason",
                "A revocation reason is required."
            );
        }

    } else {

        if (
            this.revokedBy ||
            this.revokedAt ||
            this.revocationReason
        ) {
            this.invalidate(
                "status",
                "Revocation details are only allowed for revoked applications."
            );
        }
    }
});

// ==========================================
// DATABASE INDEXES
// ==========================================

// Retrieve application history for a user
verificationSchema.index({
    userId: 1,
    createdAt: -1
});

// Retrieve applications by status
verificationSchema.index({
    status: 1,
    createdAt: -1
});

// Prevent multiple active applications per user
verificationSchema.index(
    {
        userId: 1
    },
    {
        unique: true,
        partialFilterExpression: {
            status: {
                $in: ["Pending", "Approved"]
            }
        },
        name: "unique_active_verification_per_user"
    }
);

// ==========================================
// CREATE AND EXPORT MODEL
// ==========================================

const Verification = mongoose.model(
    "Verification",
    verificationSchema
);

module.exports = Verification;
