// ==========================================
// MEDISHARE ORGANISATION VERIFICATION ROUTES
// ==========================================

const express = require("express");

// Import authentication middleware
const {
    protect
} = require("../middleware/authMiddleware");

// Import role authorization middleware
const {
    authorizeRoles
} = require("../middleware/roleMiddleware");

// Import verification controller functions
const {

    applyForVerification,

    getMyVerificationStatus,

    getAllVerifications,

    getVerificationById,

    approveVerification,

    rejectVerification,

    revokeVerification,

    getVerificationAudit

} = require("../controllers/verificationController");

const router = express.Router();

// ==========================================
// DONOR AND NGO ROUTES
// ==========================================

// Submit verification application

router.post(
    "/apply",
    protect,
    authorizeRoles("donor", "ngo"),
    applyForVerification
);

// Get own verification status and history

router.get(
    "/my-status",
    protect,
    authorizeRoles("donor", "ngo"),
    getMyVerificationStatus
);

// ==========================================
// ADMINISTRATOR ROUTES
// ==========================================

// Get all verification applications

router.get(
    "/",
    protect,
    authorizeRoles("admin"),
    getAllVerifications
);

// Approve verification application

router.patch(
    "/:id/approve",
    protect,
    authorizeRoles("admin"),
    approveVerification
);

// Reject verification application

router.patch(
    "/:id/reject",
    protect,
    authorizeRoles("admin"),
    rejectVerification
);

// Revoke organisation verification

router.patch(
    "/:id/revoke",
    protect,
    authorizeRoles("admin"),
    revokeVerification
);

// Get application audit history

router.get(
    "/:id/audit",
    protect,
    authorizeRoles("admin"),
    getVerificationAudit
);

// Get individual verification application

router.get(
    "/:id",
    protect,
    authorizeRoles("admin"),
    getVerificationById
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;