
require("dotenv").config();

const mongoose = require("mongoose");
const Verification = require("./models/Verification");

// ==========================================
// SYNTHETIC TEST IDENTIFIERS
// ==========================================

const testUserId = new mongoose.Types.ObjectId();
const testAdminId = new mongoose.Types.ObjectId();

// ==========================================
// SYNTHETIC APPLICATION DATA
// ==========================================

const testApplication = {
    userId: testUserId,
    organizationName: "Index Test Pharmacy",
    organizationType: "Pharmacy",
    registrationNumber: `DEMO-INDEX-${testUserId}`,
    officialEmail: "indextest@example.com",
    contactNumber: "0000000000",
    address: "Synthetic Test Address, Kolkata, India"
};

let passed = 0;
let failed = 0;

// ==========================================
// TEST RESULT FUNCTIONS
// ==========================================

function pass(message) {
    console.log(`PASS: ${message}`);
    passed++;
}

function fail(message) {
    console.log(`FAIL: ${message}`);
    failed++;
}

// ==========================================
// DUPLICATE APPLICATION TEST FUNCTION
// ==========================================

async function expectDuplicate(testName) {

    try {

        await Verification.create(testApplication);

        fail(`${testName} - Duplicate was accepted.`);

    } catch (error) {

        if (
            error.code === 11000 &&
            error.keyPattern?.userId === 1
        ) {

            pass(testName);

        } else {

            fail(`${testName} - Unexpected error.`);
            console.log("Error type:", error.name);
            console.log("Error code:", error.code);
        }
    }
}

// ==========================================
// MAIN DATABASE INDEX TEST
// ==========================================

async function runIndexTests() {

    try {

        console.log("\n====================================");
        console.log("MEDISHARE VERIFICATION INDEX TESTS");
        console.log("====================================\n");

        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");

        // Ensure indexes are available
        await Verification.createIndexes();

        console.log("Verification indexes ready!\n");

        // Inspect database indexes
        const indexes =
            await Verification.collection.indexes();

        console.log("Available indexes:");

        indexes.forEach((index) => {
            console.log(`- ${index.name}`);
        });

        // Confirm unique partial index exists
        const uniqueIndex = indexes.find(
            (index) =>
                index.name ===
                "unique_active_verification_per_user"
        );

        const activeStatuses =
            uniqueIndex?.partialFilterExpression?.status?.$in;

        if (
            !uniqueIndex ||
            uniqueIndex.unique !== true ||
            uniqueIndex.key?.userId !== 1 ||
            Object.keys(uniqueIndex.key).length !== 1 ||
            !Array.isArray(activeStatuses) ||
            activeStatuses.length !== 2 ||
            !activeStatuses.includes("Pending") ||
            !activeStatuses.includes("Approved")
        ) {
            throw new Error(
                "Expected unique partial index was not found."
            );
        }

        console.log("\nStarting database tests...\n");

        // ======================================
        // TEST 1: First pending application
        // ======================================

        const firstApplication =
            await Verification.create(testApplication);

        if (firstApplication.status === "Pending") {

            pass("First pending application accepted");

        } else {

            fail("Incorrect initial application status");
        }

        // ======================================
        // TEST 2: Duplicate pending application
        // ======================================

        await expectDuplicate(
            "Duplicate pending application rejected"
        );

        // ======================================
        // TEST 3: Approved application blocks
        // another pending application
        // ======================================

        firstApplication.status = "Approved";
        firstApplication.reviewedBy = testAdminId;
        firstApplication.reviewedAt = new Date();

        await firstApplication.save();

        await expectDuplicate(
            "Approved application blocks new application"
        );

        // ======================================
        // TEST 4: Revoked application allows
        // a new pending application
        // ======================================

        firstApplication.status = "Revoked";
        firstApplication.revokedBy = testAdminId;
        firstApplication.revokedAt = new Date();
        firstApplication.revocationReason =
            "Synthetic index testing";

        await firstApplication.save();

        const secondApplication =
            await Verification.create(testApplication);

        if (secondApplication.status === "Pending") {

            pass("New application allowed after revocation");

        } else {

            fail("New application has incorrect status");
        }

    } catch (error) {

        fail("Unexpected database test error");

        console.error("Error type:", error.name);
        console.error("Error code:", error.code);

    } finally {

        // ======================================
        // TEST 5: CLEANUP TEST RECORDS
        // ======================================

        try {

            if (mongoose.connection.readyState === 1) {

                const cleanup =
                    await Verification.deleteMany({
                        userId: testUserId
                    });

                console.log(
                    `\nTemporary records removed: ${cleanup.deletedCount}`
                );

                const remaining =
                    await Verification.countDocuments({
                        userId: testUserId
                    });

                if (remaining === 0) {

                    pass("All temporary test records removed");

                } else {

                    fail("Some temporary records remain");
                }

            } else {

                fail("Cleanup could not verify database records");
            }

        } catch (cleanupError) {

            fail("Temporary record cleanup failed");

            console.error(
                "Cleanup error:",
                cleanupError.name
            );

            console.log(
                "Temporary test user ID:",
                testUserId.toString()
            );
        }

        // Disconnect from MongoDB
        await mongoose.disconnect();

        console.log("MongoDB disconnected.");

        // ======================================
        // FINAL REPORT
        // ======================================

        console.log("\n====================================");
        console.log("FINAL INDEX TEST REPORT");
        console.log("====================================");

        console.log(`Total Tests: ${passed + failed}`);
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);

        const successRate =
            (passed / (passed + failed)) * 100;

        console.log(
            `Success Rate: ${successRate.toFixed(2)}%`
        );

        if (failed === 0 && passed === 5) {

            console.log(
                "\nAll database index tests passed!"
            );

        } else {

            console.log(
                "\nSome database index tests failed."
            );

            process.exitCode = 1;
        }
    }
}

runIndexTests().catch((error) => {

    console.error("Unexpected error:", error.name);
    process.exitCode = 1;
});
