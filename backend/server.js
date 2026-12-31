
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

// ==========================================
// IMPORT DATABASE MODELS
// ==========================================

const User = require("./models/User");

const Medicine = require("./models/Medicine");

const Verification = require("./models/Verification");

const AuditLog = require("./models/AuditLog");

const MedicineRequest = require("./models/MedicineRequest");

const Transfer = require("./models/Transfer");

const WorkflowAudit = require("./models/WorkflowAudit");

// ==========================================
// IMPORT API ROUTES
// ==========================================

const authRoutes = require("./routes/authRoutes");

const verificationRoutes = require("./routes/verificationRoutes");

const medicineRoutes = require("./routes/medicineRoutes");

const requestRoutes = require("./routes/requestRoutes");

const workflowRoutes = require("./routes/workflowRoutes");

const mlRoutes = require("./routes/mlRoutes");

// ==========================================
// CREATE EXPRESS APPLICATION
// ==========================================

const app = express();

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());

app.use(
    express.json({
        limit: "100kb"
    })
);

// ==========================================
// BASIC SERVER ROUTES
// ==========================================

// Home

app.get("/", (req, res) => {
    res.send("Welcome to MediShare Backend!");
});

// Health check

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        project: "MediShare",
        message: "Backend connected successfully!"
    });
});

// Database status

app.get("/api/db-status", (req, res) => {
    res.json({
        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected"
    });
});

// ==========================================
// AUTHENTICATION ROUTES
// ==========================================

app.use("/api/auth", authRoutes);

// ==========================================
// ORGANISATION VERIFICATION ROUTES
// ==========================================

app.use("/api/verifications", verificationRoutes);

// ==========================================
// MEDICINE INVENTORY ROUTES
// ==========================================

app.use("/api/medicines", medicineRoutes);

// ==========================================
// MEDICINE REQUEST ROUTES
// ==========================================

app.use("/api/requests", requestRoutes);

// ==========================================
// WORKFLOW ROUTES
// ==========================================

app.use("/api/workflow", workflowRoutes);

// ==========================================
// MACHINE LEARNING ROUTES
// ==========================================

app.use("/api/ml", mlRoutes);

// ==========================================
// UNKNOWN ROUTE HANDLER
// ==========================================

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "API endpoint not found."
    });
});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {

    if (res.headersSent) {
        return next(error);
    }

    // Invalid JSON request body

    if (error.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON request body."
        });
    }

    // Request body size limit

    if (error.type === "entity.too.large") {
        return res.status(413).json({
            success: false,
            message: "Request body is too large."
        });
    }

    // Unexpected server errors

    console.error("Server error:", error.name);

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });

});

// ==========================================
// SERVER CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 5000;

const DATABASE_NAME =
    process.env.MONGODB_DATABASE?.trim();

const DEMO_DATABASE =
    "medishare_hackathon_demo";

// ==========================================
// START SERVER
// ==========================================

async function startServer() {

    try {

        console.log(
            "\n======================================"
        );

        console.log(
            "STARTING MEDISHARE BACKEND"
        );

        console.log(
            "======================================"
        );

        // ==================================
        // VALIDATE DATABASE CONFIGURATION
        // ==================================

        if (!process.env.MONGODB_URI) {

            throw new Error(
                "MONGODB_URI is missing from .env."
            );

        }

        const demoWorkflowEnabled =
            process.env.NODE_ENV === "development" &&
            process.env.MEDISHARE_DEMO_VERIFICATION === "true";

        // Keep synthetic approval workflows isolated.

        if (
            demoWorkflowEnabled &&
            DATABASE_NAME !== DEMO_DATABASE
        ) {
            throw new Error(
                "Demo workflow requires the isolated hackathon demo database."
            );
        }

        // ==================================
        // CONNECT TO MONGODB ATLAS
        // ==================================

        const connectionOptions = DATABASE_NAME
            ? { dbName: DATABASE_NAME }
            : {};

        await mongoose.connect(
            process.env.MONGODB_URI,
            connectionOptions
        );

        console.log(
            "MongoDB connected successfully!"
        );

        console.log(
            `Active database: ${mongoose.connection.name}`
        );

        if (
            demoWorkflowEnabled &&
            mongoose.connection.name !== DEMO_DATABASE
        ) {
            throw new Error(
                "Unexpected database for synthetic demo workflow."
            );
        }

        // ==================================
        // INITIALIZE DATABASE INDEXES
        // ==================================

        await User.createIndexes();

        console.log(
            "User indexes initialized successfully!"
        );

        await Verification.createIndexes();

        console.log(
            "Verification indexes initialized successfully!"
        );

        await AuditLog.createIndexes();

        console.log(
            "AuditLog indexes initialized successfully!"
        );

        await Medicine.createIndexes();

        console.log(
            "Medicine indexes initialized successfully!"
        );

        await MedicineRequest.createIndexes();

        console.log(
            "MedicineRequest indexes initialized successfully!"
        );

        await Transfer.createIndexes();

        console.log(
            "Transfer indexes initialized successfully!"
        );

        await WorkflowAudit.createIndexes();

        console.log(
            "WorkflowAudit indexes initialized successfully!"
        );

        // ==================================
        // DEMO WORKFLOW CONFIGURATION
        // ==================================

        if (demoWorkflowEnabled) {

            console.log(
                "Synthetic demo workflow enabled."
            );

        } else {

            console.log(
                "Synthetic demo workflow disabled."
            );

        }

        // ==================================
        // MACHINE LEARNING CONFIGURATION
        // ==================================

        if (
            process.env.MEDISHARE_ML_DEMO === "true"
        ) {

            console.log(
                "Synthetic ML demonstration enabled."
            );

        } else {

            console.log(
                "Synthetic ML demonstration disabled."
            );

        }

        console.log(
            "Machine Learning routes registered!"
        );

        // ==================================
        // START EXPRESS SERVER
        // ==================================

        app.listen(PORT, () => {

            console.log(
                "======================================"
            );

            console.log(
                `MediShare server running on port ${PORT}`
            );

            console.log(
                `Backend URL: http://localhost:${PORT}`
            );

            console.log(
                "======================================\n"
            );

        });

    } catch (error) {

        console.error(
            "Server startup failed:",
            error.name
        );

        // Display only known configuration errors.
        // Avoid exposing database credentials.

        const configurationErrors = [
            "MONGODB_URI is missing from .env.",
            "Demo workflow requires the isolated hackathon demo database.",
            "Unexpected database for synthetic demo workflow."
        ];

        if (configurationErrors.includes(error.message)) {
            console.error(error.message);
        }

        await mongoose.disconnect();

        process.exit(1);

    }

}

startServer();
