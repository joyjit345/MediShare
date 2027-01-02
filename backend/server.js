
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

// ==========================================
// IMPORT DEMO CONFIGURATION
// ==========================================

const {
    DEMO_DATABASE,
    isLocalDemoEnabled,
    isHostedSimulationConfigured
} = require("./config/demoMode");

// ==========================================
// IMPORT RATE LIMIT MIDDLEWARE
// ==========================================

const {
    apiLimiter
} = require("./middleware/rateLimitMiddleware");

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
// SERVER CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 5000;

const DATABASE_NAME =
    process.env.MONGODB_DATABASE?.trim();

const IS_PRODUCTION =
    process.env.NODE_ENV === "production";

// ==========================================
// CREATE EXPRESS APPLICATION
// ==========================================

const app = express();

app.disable("x-powered-by");

// ==========================================
// FRONTEND ORIGIN CONFIGURATION
// ==========================================

const allowedOrigins = new Set();

function configureFrontendOrigins() {

    const configuredOrigins =
        process.env.FRONTEND_URL?.trim();

    if (IS_PRODUCTION && !configuredOrigins) {

        throw new Error(
            "FRONTEND_URL is required in production."
        );

    }

    const origins = (
        configuredOrigins ||
        "http://localhost:5173"
    )
        .split(",")
        .map(origin => origin.trim())
        .filter(Boolean);

    for (const origin of origins) {

        let parsed;

        try {

            parsed = new URL(origin);

        } catch {

            throw new Error(
                "Invalid FRONTEND_URL configuration."
            );

        }

        if (
            !["http:", "https:"].includes(parsed.protocol) ||
            parsed.username ||
            parsed.password ||
            parsed.pathname !== "/" ||
            parsed.search ||
            parsed.hash
        ) {

            throw new Error(
                "Invalid FRONTEND_URL configuration."
            );

        }

        if (
            IS_PRODUCTION &&
            parsed.protocol !== "https:"
        ) {

            throw new Error(
                "Production frontend origins must use HTTPS."
            );

        }

        allowedOrigins.add(parsed.origin);

    }

    if (!IS_PRODUCTION) {

        allowedOrigins.add(
            "http://localhost:5173"
        );

        allowedOrigins.add(
            "http://127.0.0.1:5173"
        );

    }

    if (allowedOrigins.size === 0) {

        throw new Error(
            "Invalid FRONTEND_URL configuration."
        );

    }

}

// ==========================================
// REVERSE PROXY CONFIGURATION
// ==========================================

function configureTrustProxy() {

    const configuredProxy =
        process.env.TRUST_PROXY?.trim();

    // Default: do not trust forwarded IP headers.

    if (
        !configuredProxy ||
        configuredProxy === "false"
    ) {

        app.set("trust proxy", false);

        return;

    }

    // Only configure trusted proxy addresses or
    // networks after verifying the hosting setup.
    // Do not enable unrestricted proxy trust.

    const trustedNetworks = configuredProxy
        .split(",")
        .map(value => value.trim())
        .filter(Boolean);

    const net = require("node:net");

    const validNetworks = trustedNetworks.every(value => {

        const parts = value.split("/");

        if (parts.length > 2) {
            return false;
        }

        const version = net.isIP(parts[0]);

        if (!version) {
            return false;
        }

        if (parts.length === 1) {
            return true;
        }

        if (!/^\d+$/.test(parts[1])) {
            return false;
        }

        const prefix = Number(parts[1]);

        return prefix > 0 &&
            prefix <= (version === 4 ? 32 : 128);

    });

    if (
        trustedNetworks.length === 0 ||
        !validNetworks
    ) {

        throw new Error(
            "Invalid TRUST_PROXY configuration."
        );

    }

    app.set(
        "trust proxy",
        trustedNetworks
    );

}

// ==========================================
// CORS CONFIGURATION
// ==========================================

const corsOptions = {

    origin: function (origin, callback) {

        // Allow non-browser clients such as
        // Thunder Client and server health checks.
        // Authentication still applies to protected APIs.

        if (!origin) {

            return callback(null, true);

        }

        // Allow configured frontend origins.

        if (allowedOrigins.has(origin)) {

            return callback(null, true);

        }

        const error = new Error(
            "Origin is not allowed by CORS."
        );

        error.code = "CORS_NOT_ALLOWED";

        return callback(error);

    },

    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    credentials: false,

    optionsSuccessStatus: 204,

    maxAge: 600

};

// ==========================================
// APPLICATION MIDDLEWARE
// ==========================================

// Cross-Origin Resource Sharing

app.use(cors(corsOptions));

// Basic response security headers

app.use((req, res, next) => {

    res.setHeader(
        "X-Content-Type-Options",
        "nosniff"
    );

    res.setHeader(
        "X-Frame-Options",
        "DENY"
    );

    res.setHeader(
        "Referrer-Policy",
        "no-referrer"
    );

    next();

});

// General API rate limiting

app.use("/api", apiLimiter);

// JSON request body parser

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

    res.send(
        "Welcome to MediShare Backend!"
    );

});

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {

    res.json({

        success: true,

        project: "MediShare",

        message:
            "Backend connected successfully!"

    });

});

// ==========================================
// DATABASE STATUS
// ==========================================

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

app.use(
    "/api/auth",
    authRoutes
);

// ==========================================
// ORGANISATION VERIFICATION ROUTES
// ==========================================

app.use(
    "/api/verifications",
    verificationRoutes
);

// ==========================================
// MEDICINE INVENTORY ROUTES
// ==========================================

app.use(
    "/api/medicines",
    medicineRoutes
);

// ==========================================
// MEDICINE REQUEST ROUTES
// ==========================================

app.use(
    "/api/requests",
    requestRoutes
);

// ==========================================
// WORKFLOW ROUTES
// ==========================================

app.use(
    "/api/workflow",
    workflowRoutes
);

// ==========================================
// MACHINE LEARNING ROUTES
// ==========================================

app.use(
    "/api/ml",
    mlRoutes
);

// ==========================================
// UNKNOWN ROUTE HANDLER
// ==========================================

app.use((req, res) => {

    return res.status(404).json({

        success: false,

        message:
            "API endpoint not found."

    });

});

// ==========================================
// GLOBAL ERROR HANDLER
// ==========================================

app.use((error, req, res, next) => {

    if (res.headersSent) {

        return next(error);

    }

    // Disallowed frontend origin

    if (error.code === "CORS_NOT_ALLOWED") {

        return res.status(403).json({

            success: false,

            message:
                "Origin is not allowed by CORS."

        });

    }

    // Invalid JSON request body

    if (error.type === "entity.parse.failed") {

        return res.status(400).json({

            success: false,

            message:
                "Invalid JSON request body."

        });

    }

    // Request body size limit

    if (error.type === "entity.too.large") {

        return res.status(413).json({

            success: false,

            message:
                "Request body is too large."

        });

    }

    // Unexpected server errors

    console.error(

        "Server error:",

        error.name

    );

    return res.status(500).json({

        success: false,

        message:
            "Internal server error."

    });

});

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
        // VALIDATE FRONTEND CONFIGURATION
        // ==================================

        configureFrontendOrigins();

        configureTrustProxy();

        console.log(
            "Frontend origin configuration validated."
        );

        // ==================================
        // VALIDATE DATABASE CONFIGURATION
        // ==================================

        if (!process.env.MONGODB_URI) {

            throw new Error(
                "MONGODB_URI is missing from .env."
            );

        }

        // Local development simulation

        const demoWorkflowEnabled =
            isLocalDemoEnabled();

        // Hosted simulation configuration

        const publicSimulationRequested =
            process.env.MEDISHARE_PUBLIC_SIMULATION === "true";

        const hostedSimulationConfigured =
            isHostedSimulationConfigured();

        // ==================================
        // VALIDATE PUBLIC SIMULATION
        // ==================================

        if (
            publicSimulationRequested &&
            !hostedSimulationConfigured
        ) {

            throw new Error(
                "Invalid public simulation configuration."
            );

        }

        // ==================================
        // ENFORCE DATABASE ISOLATION
        // ==================================

        if (
            (
                demoWorkflowEnabled ||
                hostedSimulationConfigured
            ) &&
            DATABASE_NAME !== DEMO_DATABASE
        ) {

            throw new Error(
                "Demo workflow requires the isolated hackathon demo database."
            );

        }

        // ==================================
        // CONNECT TO MONGODB ATLAS
        // ==================================

        const connectionOptions =
            DATABASE_NAME
                ? { dbName: DATABASE_NAME }
                : {};

        await mongoose.connect(

            process.env.MONGODB_URI,

            connectionOptions

        );

        // ==================================
        // VERIFY CONNECTED DATABASE
        // ==================================

        if (
            (
                demoWorkflowEnabled ||
                hostedSimulationConfigured
            ) &&
            mongoose.connection.name !== DEMO_DATABASE
        ) {

            throw new Error(
                "Unexpected database for synthetic demo workflow."
            );

        }

        console.log(
            "MongoDB connected successfully!"
        );

        console.log(
            `Active database: ${mongoose.connection.name}`
        );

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
        // ENVIRONMENT CONFIGURATION
        // ==================================

        console.log(
            `Environment: ${process.env.NODE_ENV || "Not configured"}`
        );

        // ==================================
        // CORS CONFIGURATION
        // ==================================

        console.log(
            "CORS protection enabled."
        );

        console.log(
            "Allowed frontend origins:"
        );

        for (const origin of allowedOrigins) {

            console.log(` - ${origin}`);

        }

        // ==================================
        // PROXY CONFIGURATION
        // ==================================

        if (app.get("trust proxy")) {

            console.log(
                "Configured reverse proxy trust enabled."
            );

        } else {

            console.log(
                "Reverse proxy trust disabled."
            );

            if (IS_PRODUCTION) {

                console.warn(
                    "Verify proxy configuration before relying on per-client rate limits."
                );

            }

        }

        // ==================================
        // LOCAL DEMO WORKFLOW CONFIGURATION
        // ==================================

        if (demoWorkflowEnabled) {

            console.log(
                "Local synthetic demo workflow enabled."
            );

        } else {

            console.log(
                "Local synthetic demo workflow disabled."
            );

        }

        // ==================================
        // HOSTED SIMULATION CONFIGURATION
        // ==================================

        if (hostedSimulationConfigured) {

            console.log(
                "Public simulation configuration validated."
            );

            console.log(
                "Synthetic workflow operations remain subject to controller safeguards."
            );

        } else {

            console.log(
                "Public simulation disabled."
            );

        }

        // ==================================
        // RATE LIMIT CONFIGURATION
        // ==================================

        console.log(
            "General API rate limiter enabled."
        );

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

            "Invalid public simulation configuration.",

            "Demo workflow requires the isolated hackathon demo database.",

            "Unexpected database for synthetic demo workflow.",

            "FRONTEND_URL is required in production.",

            "Invalid FRONTEND_URL configuration.",

            "Production frontend origins must use HTTPS.",

            "Invalid TRUST_PROXY configuration."

        ];

        if (
            configurationErrors.includes(error.message)
        ) {

            console.error(error.message);

        }

        await mongoose.disconnect();

        process.exit(1);

    }

}

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

startServer();
