const mongoose = require("mongoose");

const transferSchema = new mongoose.Schema(
    {
        requestId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MedicineRequest",
            required: true,
            immutable: true,
            unique: true
        },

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
            immutable: true
        },

        donorOrganization: {
            type: String,
            required: true,
            immutable: true
        },

        ngoOrganization: {
            type: String,
            required: true,
            immutable: true
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
            immutable: true,
            validate: Number.isSafeInteger
        },

        status: {
            type: String,
            enum: [
                "Reserved",
                "Completed",
                "Cancelled"
            ],
            default: "Reserved"
        },

        approvedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        completedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        completedAt: {
            type: Date,
            default: null
        },

        cancelledBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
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

transferSchema.index({
    donorId: 1,
    createdAt: -1
});

transferSchema.index({
    ngoId: 1,
    createdAt: -1
});

transferSchema.index({
    status: 1,
    createdAt: -1
});

const Transfer = mongoose.model(
    "Transfer",
    transferSchema
);

module.exports = Transfer;