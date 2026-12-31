require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Verification = require("../models/Verification");
const Medicine = require("../models/Medicine");
const MedicineRequest = require("../models/MedicineRequest");
const Transfer = require("../models/Transfer");
const WorkflowAudit = require("../models/WorkflowAudit");
const AuditLog = require("../models/AuditLog");

// ==========================================
// DEMO CONFIGURATION
// ==========================================

const DEMO_DATABASE = "medishare_hackathon_demo";
const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD;
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD;

const regions = [
    "Garia",
    "Jadavpur",
    "Salt Lake",
    "Behala",
    "Dum Dum"
];

const ngoNames = [
    "Hope Foundation",
    "Care Foundation",
    "Health Foundation",
    "Community Care",
    "Life Foundation"
];

const medicineCatalog = [
    ["Demo Paracetamol", "Analgesic"],
    ["Demo Cetirizine", "Antihistamine"],
    ["Demo Vitamin C", "Vitamin"],
    ["Demo ORS", "Electrolyte"],
    ["Demo Calcium", "Supplement"],
    ["Demo Antacid", "Gastrointestinal"]
];

const models = [
    User,
    Verification,
    Medicine,
    MedicineRequest,
    Transfer,
    WorkflowAudit,
    AuditLog
];

const donors = [];
const ngos = [];
const medicines = [];

const day = 24 * 60 * 60 * 1000;

const dateAfter = (days) =>
    new Date(Date.now() + days * day);

const dateBefore = (days) =>
    new Date(Date.now() - days * day);

// ==========================================
// MAIN SEED FUNCTION
// ==========================================

async function seedDemoData() {
    let session;

    try {
        if (
            process.env.NODE_ENV !== "development" ||
            process.env.MEDISHARE_DEMO_VERIFICATION !== "true"
        ) {
            throw new Error(
                "Development demo mode must be enabled."
            );
        }

        if (
            !DEMO_PASSWORD ||
            !ADMIN_PASSWORD ||
            DEMO_PASSWORD.length < 12 ||
            ADMIN_PASSWORD.length < 12 ||
            Buffer.byteLength(DEMO_PASSWORD) > 72 ||
            Buffer.byteLength(ADMIN_PASSWORD) > 72 ||
            DEMO_PASSWORD === ADMIN_PASSWORD
        ) {
            throw new Error(
                "Set two different demo passwords, each at least 12 characters and at most 72 bytes."
            );
        }

        const uri = process.env.MONGODB_URI;

        if (!uri) {
            throw new Error("MONGO_URI is missing.");
        }

        await mongoose.connect(uri, {
            dbName: DEMO_DATABASE
        });

        if (mongoose.connection.name !== DEMO_DATABASE) {
            throw new Error("Incorrect demo database.");
        }

        console.log("Connected to isolated demo database.");

        for (const Model of models) {
            await Model.createCollection().catch((error) => {
                if (error.code !== 48) throw error;
            });

            await Model.createIndexes();
        }

        // Never overwrite existing records.

        const existingCounts = await Promise.all(
            models.map((Model) => Model.countDocuments())
        );

        if (existingCounts.some((count) => count > 0)) {
            console.log(
                "Demo database already contains records. No changes made."
            );
            return;
        }

        const passwordHash = await bcrypt.hash(
            DEMO_PASSWORD,
            12
        );

        const adminHash = await bcrypt.hash(
            ADMIN_PASSWORD,
            12
        );

        session = await mongoose.startSession();

        await session.withTransaction(async () => {
            donors.length = 0;
            ngos.length = 0;
            medicines.length = 0;

            async function create(Model, data) {
                const [document] = await Model.create(
                    [data],
                    { session }
                );

                return document;
            }

            // ==================================
            // ADMINISTRATOR
            // ==================================

            const admin = await create(User, {
                name: "Synthetic Demo Administrator",
                email: "admin@medishare.example",
                password: adminHash,
                role: "admin",
                organizationName: "MediShare Demo Administration",
                isVerified: true
            });

            // ==================================
            // ORGANISATION VERIFICATION
            // ==================================

            async function createOrganisation(
                role,
                index
            ) {
                const region = regions[index];

                const organizationName =
                    role === "donor"
                        ? `Demo ${region} Pharmacy`
                        : `Demo ${ngoNames[index]}`;

                const email =
                    `${role}${index + 1}@medishare.example`;

                const user = await create(User, {
                    name: `Demo ${role} ${index + 1}`,
                    email,
                    password: passwordHash,
                    role,
                    organizationName,
                    isVerified: true
                });

                const verification = await create(
                    Verification,
                    {
                        userId: user._id,
                        organizationName,

                        organizationType:
                            role === "donor"
                                ? "Pharmacy"
                                : "NGO",

                        registrationNumber:
                            `SYNTHETIC-${role.toUpperCase()}-${index + 1}`,

                        officialEmail: email,

                        contactNumber: "0000000000",

                        address:
                            `Synthetic demonstration address, ${region}, Kolkata`,

                        documents: [],
                        status: "Approved",
                        reviewedBy: admin._id,
                        reviewedAt: dateBefore(10)
                    }
                );

                await create(AuditLog, {
                    actorId: admin._id,
                    actorRole: "admin",
                    action: "VERIFICATION_APPROVED",
                    targetUserId: user._id,
                    verificationId: verification._id,
                    previousStatus: "Pending",
                    newStatus: "Approved",
                    previousIsVerified: false,
                    newIsVerified: true,
                    reason: "Synthetic seeded demonstration event.",
                    demoOnly: true
                });

                return user;
            }

            // ==================================
            // CREATE DONORS AND NGOS
            // ==================================

            for (let i = 0; i < 5; i++) {
                donors.push(
                    await createOrganisation("donor", i)
                );

                ngos.push(
                    await createOrganisation("ngo", i)
                );
            }

            console.log("Prepared 10 demo organisations.");

            // ==================================
            // WORKFLOW AUDIT HELPER
            // ==================================

            async function audit(data) {
                return create(WorkflowAudit, {
                    actorId: admin._id,
                    reason: "Synthetic seeded demonstration event.",
                    demoOnly: true,
                    ...data
                });
            }

            // ==================================
            // CREATE 30 MEDICINE BATCHES
            // ==================================

            for (let i = 0; i < 30; i++) {
                const donorIndex = i % donors.length;
                const donor = donors[donorIndex];

                const [medicineName, category] =
                    medicineCatalog[
                        i % medicineCatalog.length
                    ];

                const status =
                    i < 24
                        ? "Approved"
                        : i < 28
                            ? "Pending"
                            : "Rejected";

                const medicine = await create(Medicine, {
                    medicineName,
                    category,
                    quantity: 100 + i * 15,
                    expiryDate: dateAfter(45 + i * 10),

                    donorId: donor._id,
                    donorOrganization:
                        donor.organizationName,

                    storageLocation:
                        `${regions[donorIndex]}, Kolkata`,

                    batchNumber:
                        `SYNTHETIC-BATCH-${String(i + 1).padStart(3, "0")}`,

                    manufacturer:
                        "Synthetic Demo Manufacturer",

                    storageConditions:
                        "Synthetic record; not real storage guidance.",

                    verificationStatus: status,

                    reviewedBy:
                        status === "Pending"
                            ? null
                            : admin._id,

                    reviewedAt:
                        status === "Pending"
                            ? null
                            : dateBefore(7),

                    rejectionReason:
                        status === "Rejected"
                            ? "Synthetic rejection example."
                            : null,

                    demoOnly: true,
                    createdAt: dateBefore(8)
                });

                medicines.push(medicine);

                if (status !== "Pending") {
                    await audit({
                        action:
                            status === "Approved"
                                ? "MEDICINE_APPROVED"
                                : "MEDICINE_REJECTED",

                        medicineId: medicine._id,
                        previousStatus: "Pending",
                        newStatus: status,
                        previousQuantity: medicine.quantity,
                        newQuantity: medicine.quantity
                    });
                }
            }

            console.log("Prepared 30 synthetic medicine batches.");

            // ==================================
            // CREATE 15 MEDICINE REQUESTS
            // ==================================

            for (let i = 0; i < 15; i++) {
                const medicine = medicines[i];
                const ngo = ngos[i % ngos.length];

                const requestedQuantity =
                    20 + i * 3;

                const status =
                    i < 4
                        ? "Completed"
                        : i < 7
                            ? "Approved"
                            : i === 7
                                ? "Cancelled"
                                : i < 13
                                    ? "Pending"
                                    : "Rejected";

                const hasTransfer = i < 8;

                const reviewed =
                    status !== "Pending";

                const request = await create(
                    MedicineRequest,
                    {
                        medicineId: medicine._id,
                        donorId: medicine.donorId,
                        ngoId: ngo._id,

                        medicineName:
                            medicine.medicineName,

                        donorOrganization:
                            medicine.donorOrganization,

                        ngoOrganization:
                            ngo.organizationName,

                        requestedQuantity,

                        purpose:
                            "Synthetic hackathon workflow demonstration.",

                        status,

                        reviewedBy:
                            reviewed ? admin._id : null,

                        reviewedAt:
                            reviewed ? dateBefore(3) : null,

                        rejectionReason:
                            status === "Rejected"
                                ? "Synthetic rejection example."
                                : null,

                        cancelledAt:
                            status === "Cancelled"
                                ? dateBefore(1)
                                : null,

                        cancellationReason:
                            status === "Cancelled"
                                ? "Synthetic cancellation example."
                                : null,

                        completedAt:
                            status === "Completed"
                                ? dateBefore(1)
                                : null,

                        demoOnly: true,
                        createdAt: dateBefore(5)
                    }
                );

                // ==============================
                // CREATE SIMULATED TRANSFERS
                // ==============================

                if (hasTransfer) {
                    const transferStatus =
                        status === "Completed"
                            ? "Completed"
                            : status === "Cancelled"
                                ? "Cancelled"
                                : "Reserved";

                    const originalQuantity =
                        medicine.quantity;

                    const reservedQuantity =
                        originalQuantity - requestedQuantity;

                    if (reservedQuantity < 0) {
                        throw new Error(
                            "Synthetic inventory is insufficient."
                        );
                    }

                    // Completed and reserved transfers
                    // reduce available inventory.
                    // Cancelled transfers restore it.

                    medicine.quantity =
                        transferStatus === "Cancelled"
                            ? originalQuantity
                            : reservedQuantity;

                    await medicine.save({ session });

                    const transfer = await create(
                        Transfer,
                        {
                            requestId: request._id,
                            medicineId: medicine._id,
                            donorId: medicine.donorId,
                            ngoId: ngo._id,

                            medicineName:
                                medicine.medicineName,

                            donorOrganization:
                                medicine.donorOrganization,

                            ngoOrganization:
                                ngo.organizationName,

                            quantity: requestedQuantity,
                            status: transferStatus,
                            approvedBy: admin._id,

                            completedBy:
                                transferStatus === "Completed"
                                    ? admin._id
                                    : null,

                            completedAt:
                                transferStatus === "Completed"
                                    ? dateBefore(1)
                                    : null,

                            cancelledBy:
                                transferStatus === "Cancelled"
                                    ? admin._id
                                    : null,

                            cancelledAt:
                                transferStatus === "Cancelled"
                                    ? dateBefore(1)
                                    : null,

                            cancellationReason:
                                transferStatus === "Cancelled"
                                    ? "Synthetic cancellation example."
                                    : null,

                            demoOnly: true,
                            createdAt: dateBefore(3)
                        }
                    );

                    await audit({
                        action: "REQUEST_APPROVED",
                        medicineId: medicine._id,
                        requestId: request._id,
                        transferId: transfer._id,
                        previousStatus: "Pending",
                        newStatus: "Approved",
                        previousQuantity: originalQuantity,
                        newQuantity: reservedQuantity
                    });

                    if (transferStatus === "Completed") {
                        await audit({
                            action: "TRANSFER_COMPLETED",
                            medicineId: medicine._id,
                            requestId: request._id,
                            transferId: transfer._id,
                            previousStatus: "Reserved",
                            newStatus: "Completed",
                            previousQuantity: reservedQuantity,
                            newQuantity: reservedQuantity
                        });
                    }

                    if (transferStatus === "Cancelled") {
                        await audit({
                            action: "TRANSFER_CANCELLED",
                            medicineId: medicine._id,
                            requestId: request._id,
                            transferId: transfer._id,
                            previousStatus: "Reserved",
                            newStatus: "Cancelled",
                            previousQuantity: reservedQuantity,
                            newQuantity: originalQuantity
                        });
                    }
                }

                if (status === "Rejected") {
                    await audit({
                        action: "REQUEST_REJECTED",
                        medicineId: medicine._id,
                        requestId: request._id,
                        previousStatus: "Pending",
                        newStatus: "Rejected",
                        previousQuantity: medicine.quantity,
                        newQuantity: medicine.quantity
                    });
                }
            }

            console.log("Prepared 15 medicine requests.");
            console.log("Prepared 8 simulated transfers.");
        });

        // ==================================
        // FINAL DATABASE SUMMARY
        // ==================================

        console.log("\n================================");
        console.log("MEDISHARE DEMO SEED COMPLETED");
        console.log("================================");

        console.table({
            Donors: await User.countDocuments({
                role: "donor"
            }),

            NGOs: await User.countDocuments({
                role: "ngo"
            }),

            Administrators: await User.countDocuments({
                role: "admin"
            }),

            Verifications:
                await Verification.countDocuments(),

            Medicines:
                await Medicine.countDocuments(),

            Requests:
                await MedicineRequest.countDocuments(),

            Transfers:
                await Transfer.countDocuments(),

            WorkflowAudits:
                await WorkflowAudit.countDocuments(),

            VerificationAudits:
                await AuditLog.countDocuments()
        });

        console.log("\nDemo login emails:");
        console.log("donor1@medishare.example");
        console.log("ngo1@medishare.example");
        console.log("admin@medishare.example");

        console.log("\nSynthetic demonstration only.");

    } catch (error) {
        console.error(
            "Demo seed failed:",
            error.message
        );

        process.exitCode = 1;

    } finally {
        if (session) {
            await session.endSession();
        }

        await mongoose.disconnect();
    }
}

seedDemoData();
