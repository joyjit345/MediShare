const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
    {
        medicineName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        category: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        quantity: {
            type: Number,
            required: true,
            min: 0,
            validate: {
                validator: Number.isSafeInteger,
                message: "Quantity must be a whole number."
            }
        },

        expiryDate: {
            type: Date,
            required: true
        },

        donorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        donorOrganization: {
            type: String,
            required: true,
            trim: true
        },

        storageLocation: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },

        batchNumber: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },

        manufacturer: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150
        },

        storageConditions: {
            type: String,
            required: true,
            trim: true,
            maxlength: 300
        },

        verificationStatus: {
            type: String,
            enum: [
                "Pending",
                "Approved",
                "Rejected"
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

        withdrawnAt: {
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

// Database indexes

medicineSchema.index({
    donorId: 1,
    createdAt: -1
});

medicineSchema.index({
    verificationStatus: 1,
    expiryDate: 1
});

medicineSchema.index({
    medicineName: 1
});

const Medicine = mongoose.model(
    "Medicine",
    medicineSchema
);

module.exports = Medicine;