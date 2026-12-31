const express = require("express");

// Authentication
const {
    protect
} = require("../middleware/authMiddleware");

// Role authorization
const {
    authorizeRoles
} = require("../middleware/roleMiddleware");

// Medicine controllers
const {

    addMedicine,

    getMyMedicines,

    getAllMedicines,

    getAvailableMedicines,

    getMedicineById,

    updateMedicine,

    deleteMedicine

} = require("../controllers/medicineController");

const router = express.Router();

// Verification requirement for inventory browsing

function requireVerifiedOrganization(
    req,
    res,
    next
) {

    if (req.user.role === "admin") {
        return next();
    }

    if (req.user.isVerified !== true) {

        return res.status(403).json({

            success: false,

            message:
                "Organisation verification is required."

        });

    }

    next();
}

// ==========================================
// DONOR ROUTES
// ==========================================

// Add medicine

router.post(
    "/",
    protect,
    authorizeRoles("donor"),
    addMedicine
);

// Get own medicine inventory

router.get(
    "/my-inventory",
    protect,
    authorizeRoles("donor"),
    getMyMedicines
);

// Update own pending medicine

router.patch(
    "/:id",
    protect,
    authorizeRoles("donor"),
    updateMedicine
);

// Withdraw own pending medicine

router.delete(
    "/:id",
    protect,
    authorizeRoles("donor"),
    deleteMedicine
);

// ==========================================
// AVAILABLE INVENTORY
// ==========================================

router.get(
    "/available",
    protect,
    authorizeRoles("donor", "ngo", "admin"),
    requireVerifiedOrganization,
    getAvailableMedicines
);

// ==========================================
// ADMINISTRATOR ROUTES
// ==========================================

// Get all medicine records

router.get(
    "/",
    protect,
    authorizeRoles("admin"),
    getAllMedicines
);

// ==========================================
// INDIVIDUAL MEDICINE RECORD
// ==========================================

router.get(
    "/:id",
    protect,
    authorizeRoles("donor", "admin"),
    getMedicineById
);

module.exports = router;