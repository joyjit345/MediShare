// ==========================================
// MEDISHARE MEDICINE CONTROLLER
// ==========================================

const mongoose = require("mongoose");

const Medicine = require("../models/Medicine");
const User = require("../models/User");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const allowedFields = [
    "medicineName",
    "category",
    "quantity",
    "expiryDate",
    "storageLocation",
    "batchNumber",
    "manufacturer",
    "storageConditions"
];

class RequestError extends Error {

    constructor(status, message) {

        super(message);
        this.status = status;

    }
}

function handleError(res, error) {

    if (error instanceof RequestError) {

        return res.status(error.status).json({
            success: false,
            message: error.message
        });

    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {

        return res.status(400).json({
            success: false,
            message: "Invalid medicine details."
        });

    }

    console.error(
        "Medicine controller error:",
        error.name
    );

    return res.status(500).json({
        success: false,
        message: "Internal server error."
    });
}

// Validate medicine ID

function validateMedicineId(id) {

    if (!mongoose.isObjectIdOrHexString(id)) {

        throw new RequestError(
            400,
            "Invalid medicine ID."
        );

    }
}

// Check current donor permissions

async function getVerifiedDonor(req) {

    if (!req.user) {

        throw new RequestError(
            401,
            "Authentication required."
        );

    }

    const user = await User.findById(req.user.id)
        .select(
            "_id role organizationName isVerified"
        )
        .lean();

    if (!user) {

        throw new RequestError(
            401,
            "User account no longer exists."
        );

    }

    if (user.role !== "donor") {

        throw new RequestError(
            403,
            "Only donors can perform this operation."
        );

    }

    if (user.isVerified !== true) {

        throw new RequestError(
            403,
            "Organisation verification is required."
        );

    }

    return user;
}

// Get start of current day in UTC

function getToday() {

    const today = new Date();

    today.setUTCHours(0, 0, 0, 0);

    return today;
}

// Validate inventory data

function validateMedicineData(body, partial = false) {

    if (
        !body ||
        typeof body !== "object" ||
        Array.isArray(body)
    ) {

        throw new RequestError(
            400,
            "Invalid request body."
        );

    }

    const keys = Object.keys(body);

    if (keys.length === 0) {

        throw new RequestError(
            400,
            "Medicine details are required."
        );

    }

    // Reject unknown or server-controlled fields

    if (
        keys.some(
            key => !allowedFields.includes(key)
        )
    ) {

        throw new RequestError(
            400,
            "Request contains unauthorized or unsupported fields."
        );

    }

    const result = {};

    const stringFields = [
        "medicineName",
        "category",
        "storageLocation",
        "batchNumber",
        "manufacturer",
        "storageConditions"
    ];

    // Validate text fields

    for (const field of stringFields) {

        if (
            partial &&
            !Object.hasOwn(body, field)
        ) {
            continue;
        }

        if (
            typeof body[field] !== "string" ||
            body[field].trim() === ""
        ) {

            throw new RequestError(
                400,
                `${field} is required and must be a string.`
            );

        }

        result[field] = body[field].trim();
    }

    // Validate quantity

    if (
        !partial ||
        Object.hasOwn(body, "quantity")
    ) {

        if (
            !Number.isSafeInteger(body.quantity) ||
            body.quantity < 1
        ) {

            throw new RequestError(
                400,
                "Quantity must be a positive whole number."
            );

        }

        result.quantity = body.quantity;
    }

    // Validate expiry date

    if (
        !partial ||
        Object.hasOwn(body, "expiryDate")
    ) {

        const expiryDate = body.expiryDate;

        if (
            typeof expiryDate !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)
        ) {

            throw new RequestError(
                400,
                "Expiry date must use YYYY-MM-DD format."
            );

        }

        const expiry = new Date(expiryDate);

        if (
            isNaN(expiry.getTime()) ||
            expiry.toISOString()
                .slice(0, 10) !== expiryDate
        ) {

            throw new RequestError(
                400,
                "Please provide a valid expiry date."
            );

        }

        if (expiry <= getToday()) {

            throw new RequestError(
                400,
                "Expiry date must be in the future."
            );

        }

        result.expiryDate = expiry;
    }

    return result;
}

// Validate pagination

function getPagination(query) {

    const allowedQueryFields = [
        "page",
        "limit"
    ];

    if (
        Object.keys(query).some(
            key => !allowedQueryFields.includes(key)
        )
    ) {

        throw new RequestError(
            400,
            "Unsupported query parameters."
        );

    }

    const pageValue = query.page ?? "1";

    const limitValue = query.limit ?? "10";

    if (
        typeof pageValue !== "string" ||
        typeof limitValue !== "string" ||
        !/^[1-9]\d*$/.test(pageValue) ||
        !/^[1-9]\d*$/.test(limitValue)
    ) {

        throw new RequestError(
            400,
            "Page and limit must be positive integers."
        );

    }

    const page = Number(pageValue);

    const limit = Number(limitValue);

    if (
        !Number.isSafeInteger(page) ||
        !Number.isSafeInteger(limit) ||
        page > 10000 ||
        limit > 50
    ) {

        throw new RequestError(
            400,
            "Invalid pagination values."
        );

    }

    return {
        page,
        limit,
        skip: (page - 1) * limit
    };
}

// Retrieve paginated records

async function getMedicineList(filter, query) {

    const {
        page,
        limit,
        skip
    } = getPagination(query);

    const [
        medicines,
        totalMedicines
    ] = await Promise.all([

        Medicine.find(filter)
            .sort({
                createdAt: -1,
                _id: -1
            })
            .skip(skip)
            .limit(limit)
            .lean(),

        Medicine.countDocuments(filter)

    ]);

    return {

        success: true,

        count: medicines.length,

        medicines,

        pagination: {

            page,

            limit,

            totalMedicines,

            totalPages:
                Math.ceil(totalMedicines / limit)

        }

    };
}

// ==========================================
// 1. ADD MEDICINE
// ==========================================

const addMedicine = async (req, res) => {

    try {

        const donor =
            await getVerifiedDonor(req);

        const data =
            validateMedicineData(req.body);

        const medicine = new Medicine({

            ...data,

            donorId: donor._id,

            donorOrganization:
                donor.organizationName,

            verificationStatus: "Pending"

        });

        const savedMedicine =
            await medicine.save();

        return res.status(201).json({

            success: true,

            message:
                "Medicine added successfully!",

            medicine: savedMedicine

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 2. GET MY MEDICINES
// ==========================================

const getMyMedicines = async (req, res) => {

    try {

        const filter = {

            donorId: req.user.id

        };

        const result =
            await getMedicineList(
                filter,
                req.query
            );

        return res.status(200).json(result);

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 3. GET ALL MEDICINES — ADMIN
// ==========================================

const getAllMedicines = async (req, res) => {

    try {

        const result =
            await getMedicineList(
                {},
                req.query
            );

        return res.status(200).json(result);

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 4. BROWSE APPROVED MEDICINES
// ==========================================

const getAvailableMedicines = async (req, res) => {

    try {

        const {
            page,
            limit,
            skip
        } = getPagination(req.query);

        // Check current donor verification status
        // while retrieving available inventory.

        const pipeline = [

            {
                $match: {
                    verificationStatus: "Approved",
                    withdrawnAt: null,
                    quantity: { $gt: 0 },
                    expiryDate: {
                        $gt: getToday()
                    }
                }
            },

            {
                $lookup: {

                    from: User.collection.name,

                    localField: "donorId",

                    foreignField: "_id",

                    as: "donor"
                }
            },

            {
                $match: {
                    "donor.role": "donor",
                    "donor.isVerified": true
                }
            },

            {
                $project: {

                    medicineName: 1,

                    category: 1,

                    quantity: 1,

                    expiryDate: 1,

                    donorOrganization: 1,

                    batchNumber: 1,

                    manufacturer: 1,

                    storageConditions: 1,

                    verificationStatus: 1,

                    createdAt: 1
                }
            },

            {
                $sort: {
                    expiryDate: 1,
                    _id: 1
                }
            },

            {
                $facet: {

                    medicines: [
                        { $skip: skip },
                        { $limit: limit }
                    ],

                    metadata: [
                        { $count: "total" }
                    ]

                }
            }

        ];

        const [result] =
            await Medicine.aggregate(pipeline)
                .option({
                    maxTimeMS: 5000
                });

        const medicines =
            result?.medicines || [];

        const totalMedicines =
            result?.metadata[0]?.total || 0;

        return res.status(200).json({

            success: true,

            count: medicines.length,

            medicines,

            pagination: {

                page,

                limit,

                totalMedicines,

                totalPages:
                    Math.ceil(totalMedicines / limit)

            }

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 5. GET INDIVIDUAL MEDICINE
// ==========================================

const getMedicineById = async (req, res) => {

    try {

        validateMedicineId(req.params.id);

        const filter = {

            _id: req.params.id

        };

        // Donors can access only their own records.

        if (req.user.role === "donor") {

            filter.donorId = req.user.id;

        }

        const medicine =
            await Medicine.findOne(filter).lean();

        if (!medicine) {

            throw new RequestError(
                404,
                "Medicine record not found."
            );

        }

        return res.status(200).json({

            success: true,

            medicine

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 6. UPDATE MEDICINE
// ==========================================

const updateMedicine = async (req, res) => {

    try {

        validateMedicineId(req.params.id);

        const donor =
            await getVerifiedDonor(req);

        const changes =
            validateMedicineData(
                req.body,
                true
            );

        // Only the owner can update a pending,
        // non-withdrawn medicine record.

        const updatedMedicine =
            await Medicine.findOneAndUpdate(

                {
                    _id: req.params.id,

                    donorId: donor._id,

                    verificationStatus: "Pending",

                    withdrawnAt: null
                },

                {
                    $set: changes
                },

                {
                    new: true,

                    runValidators: true
                }

            );

        if (!updatedMedicine) {

            throw new RequestError(
                404,
                "Editable medicine record not found."
            );

        }

        return res.status(200).json({

            success: true,

            message:
                "Medicine updated successfully!",

            medicine: updatedMedicine

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// 7. WITHDRAW MEDICINE
// ==========================================

const deleteMedicine = async (req, res) => {

    try {

        validateMedicineId(req.params.id);

        const donor =
            await getVerifiedDonor(req);

        // Soft deletion preserves inventory history.

        const medicine =
            await Medicine.findOneAndUpdate(

                {
                    _id: req.params.id,

                    donorId: donor._id,

                    verificationStatus: "Pending",

                    withdrawnAt: null
                },

                {
                    $set: {
                        withdrawnAt: new Date()
                    }
                },

                {
                    new: true,

                    runValidators: true
                }

            );

        if (!medicine) {

            throw new RequestError(
                404,
                "Withdrawable medicine record not found."
            );

        }

        return res.status(200).json({

            success: true,

            message:
                "Medicine withdrawn successfully!"

        });

    } catch (error) {

        return handleError(res, error);

    }
};

// ==========================================
// EXPORT CONTROLLER FUNCTIONS
// ==========================================

module.exports = {

    addMedicine,

    getMyMedicines,

    getAllMedicines,

    getAvailableMedicines,

    getMedicineById,

    updateMedicine,

    deleteMedicine

};