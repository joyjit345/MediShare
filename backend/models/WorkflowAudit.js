const mongoose = require("mongoose");

const workflowAuditSchema = new mongoose.Schema(
    {
        actorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        action: {
            type: String,
            enum: [
                "MEDICINE_APPROVED",
                "MEDICINE_REJECTED",
                "REQUEST_APPROVED",
                "REQUEST_REJECTED",
                "TRANSFER_COMPLETED",
                "TRANSFER_CANCELLED"
            ],
            required: true,
            immutable: true
        },

        medicineId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Medicine",
            required: true,
            immutable: true
        },

        requestId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "MedicineRequest",
            default: null,
            immutable: true
        },

        transferId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Transfer",
            default: null,
            immutable: true
        },

        previousStatus: {
            type: String,
            required: true,
            immutable: true
        },

        newStatus: {
            type: String,
            required: true,
            immutable: true
        },

        previousQuantity: {
            type: Number,
            min: 0,
            default: null,
            immutable: true
        },

        newQuantity: {
            type: Number,
            min: 0,
            default: null,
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

workflowAuditSchema.index({
    medicineId: 1,
    createdAt: -1
});

workflowAuditSchema.index({
    requestId: 1,
    createdAt: -1
});

workflowAuditSchema.index({
    createdAt: -1
});

const WorkflowAudit = mongoose.model(
    "WorkflowAudit",
    workflowAuditSchema
);

module.exports = WorkflowAudit;