// ==========================================
// MEDISHARE MEDICINE REQUEST ROUTES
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

// Request controller functions

const {

    createRequest,

    getMyRequests,

    getIncomingRequests,

    getAllRequests,

    getRequestById,

    cancelRequest

} = require("../controllers/requestController");

const router = express.Router();

// ==========================================
// NGO ROUTES
// ==========================================

// Submit medicine request

router.post(
    "/",
    protect,
    authorizeRoles("ngo"),
    createRequest
);

// Get own medicine requests

router.get(
    "/my-requests",
    protect,
    authorizeRoles("ngo"),
    getMyRequests
);

// Cancel own pending request

router.patch(
    "/:id/cancel",
    protect,
    authorizeRoles("ngo"),
    cancelRequest
);

// ==========================================
// DONOR ROUTES
// ==========================================

// Get incoming medicine requests

router.get(
    "/incoming",
    protect,
    authorizeRoles("donor"),
    getIncomingRequests
);

// ==========================================
// ADMINISTRATOR ROUTES
// ==========================================

// Get all medicine requests

router.get(
    "/",
    protect,
    authorizeRoles("admin"),
    getAllRequests
);

// ==========================================
// SHARED ROUTES
// ==========================================

// Get individual medicine request

router.get(
    "/:id",
    protect,
    authorizeRoles(
        "donor",
        "ngo",
        "admin"
    ),
    getRequestById
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;