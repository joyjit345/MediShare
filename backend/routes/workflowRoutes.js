// ==========================================
// MEDISHARE WORKFLOW ROUTES
// ==========================================

const express = require("express");

// Authentication middleware

const {
    protect
} = require("../middleware/authMiddleware");

// Role authorization middleware

const {
    authorizeRoles
} = require("../middleware/roleMiddleware");

// Workflow controller

const {

    approveMedicine,

    rejectMedicine,

    approveRequest,

    rejectRequest,

    completeTransfer,

    cancelTransfer,

    getTransfers,

    getWorkflowAudits

} = require("../controllers/workflowController");

const router = express.Router();

// ==========================================
// ADMINISTRATOR MEDICINE REVIEW
// ==========================================

// Approve synthetic medicine record

router.patch(
    "/medicines/:id/approve",
    protect,
    authorizeRoles("admin"),
    approveMedicine
);

// Reject medicine record

router.patch(
    "/medicines/:id/reject",
    protect,
    authorizeRoles("admin"),
    rejectMedicine
);

// ==========================================
// ADMINISTRATOR REQUEST MANAGEMENT
// ==========================================

// Approve request and reserve inventory

router.patch(
    "/requests/:id/approve",
    protect,
    authorizeRoles("admin"),
    approveRequest
);

// Reject medicine request

router.patch(
    "/requests/:id/reject",
    protect,
    authorizeRoles("admin"),
    rejectRequest
);

// ==========================================
// TRANSFER MANAGEMENT
// ==========================================

// Complete simulated transfer

router.patch(
    "/transfers/:id/complete",
    protect,
    authorizeRoles("admin"),
    completeTransfer
);

// Cancel transfer and restore stock

router.patch(
    "/transfers/:id/cancel",
    protect,
    authorizeRoles("admin"),
    cancelTransfer
);

// Get transfer history

router.get(
    "/transfers",
    protect,
    authorizeRoles("donor", "ngo", "admin"),
    getTransfers
);

// ==========================================
// WORKFLOW AUDIT HISTORY
// ==========================================

router.get(
    "/audits",
    protect,
    authorizeRoles("admin"),
    getWorkflowAudits
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;