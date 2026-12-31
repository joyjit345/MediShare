const mongoose = require("mongoose");

const medicineRequestSchema = new mongoose.Schema(
    {
        medicineId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Medicine",
            required: true,
            immutable: true
        },

        donorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        ngoId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        medicineName: {
            type: String,
            required: true,
            trim: true,
            immutable: true
        },

        donorOrganization: {
            type: String,
            required: true,
            trim: true,
            immutable: true
        },

        ngoOrganization: {
            type: String,
            required: true,
            trim: true,
            immutable: true
        },

        requestedQuantity: {
            type: Number,
            required: true,
            min: 1,
            immutable: true,
            validate: {

                validator: Number.isSafeInteger,

                message:
                    "Requested quantity must be a whole number."
            }
        },

        purpose: {
            type: String,
            required: true,
            trim: true,
            maxlength: 500
        },

        status: {
            type: String,
            enum: [
                "Pending",
                "Approved",
                "Rejected",
                "Cancelled",
                "Completed"
            ],
            default: "Pending"
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        rejectionReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null
        },

        cancelledAt: {
            type: Date,
            default: null
        },

        cancellationReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: null
        },

        completedAt: {
            type: Date,
            default: null
        },

        demoOnly: {
            type: Boolean,
            default: true,
            immutable: true
        }
    },
    {
        timestamps: true
    }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

// Retrieve NGO request history

medicineRequestSchema.index({
    ngoId: 1,
    createdAt: -1
});

// Retrieve donor's incoming requests

medicineRequestSchema.index({
    donorId: 1,
    createdAt: -1
});

// Retrieve requests by status

medicineRequestSchema.index({
    status: 1,
    createdAt: -1
});

// Prevent duplicate pending requests
// for the same medicine from the same NGO

medicineRequestSchema.index(
    {
        medicineId: 1,
        ngoId: 1
    },
    {
        unique: true,

        partialFilterExpression: {
            status: "Pending"
        },

        name: "unique_pending_medicine_request"
    }
);

const MedicineRequest = mongoose.model(
    "MedicineRequest",
    medicineRequestSchema
);

module.exports = MedicineRequest;