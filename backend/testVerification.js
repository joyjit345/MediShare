
const mongoose = require("mongoose");
const Verification = require("./models/Verification");

// ==========================================
// SYNTHETIC TEST DATA
// ==========================================

const validApplication = {
    userId: new mongoose.Types.ObjectId(),
    organizationName: "Demo Pharmacy",
    organizationType: "Pharmacy",
    registrationNumber: "DEMO-REG-001",
    officialEmail: "pharmacy@example.com",
    contactNumber: "0000000000",
    address: "Demo Address, Kolkata, India"
};

let passed = 0;
let failed = 0;

// ==========================================
// REUSABLE TEST FUNCTION
// ==========================================

async function runTest(
    testName,
    data,
    expectedValid,
    expectedErrorField = null
) {
    try {

        const application = new Verification(data);

        // Validate without saving to MongoDB
        await application.validate();

        if (expectedValid) {

            console.log(`PASS: ${testName}`);
            passed++;

        } else {

            console.log(
                `FAIL: ${testName} - Invalid data was accepted.`
            );

            failed++;
        }

    } catch (error) {

        const correctValidationError =
            error.name === "ValidationError" &&
            (
                expectedErrorField === null ||
                Boolean(error.errors?.[expectedErrorField])
            );

        if (!expectedValid && correctValidationError) {

            console.log(`PASS: ${testName}`);
            passed++;

        } else {

            console.log(`FAIL: ${testName}`);
            console.log(`Reason: ${error.message}`);

            failed++;
        }
    }
}

// ==========================================
// RUN VERIFICATION MODEL TESTS
// ==========================================

async function runAllTests() {

    console.log("\n====================================");
    console.log("MEDISHARE VERIFICATION MODEL TESTS");
    console.log("====================================\n");

    // Test 2: Valid application
    await runTest(
        "Valid application",
        validApplication,
        true
    );

    // Test 3: Default status
    const application = new Verification(validApplication);

    if (application.status === "Pending") {

        console.log("PASS: Default status is Pending");
        passed++;

    } else {

        console.log("FAIL: Incorrect default status");
        failed++;
    }

    // Test 4: Missing required field
    await runTest(
        "Missing organisation name",
        {
            ...validApplication,
            organizationName: undefined
        },
        false,
        "organizationName"
    );

    // Test 5: Invalid organisation type
    await runTest(
        "Invalid organisation type",
        {
            ...validApplication,
            organizationType: "InvalidType"
        },
        false,
        "organizationType"
    );

    // Test 6: Invalid email
    await runTest(
        "Invalid official email",
        {
            ...validApplication,
            officialEmail: "invalidemail"
        },
        false,
        "officialEmail"
    );

    // Test 7: Invalid contact number
    await runTest(
        "Invalid contact number",
        {
            ...validApplication,
            contactNumber: "abc123"
        },
        false,
        "contactNumber"
    );

    // Test 8: Invalid status
    await runTest(
        "Invalid application status",
        {
            ...validApplication,
            status: "Completed"
        },
        false,
        "status"
    );

    // Test 9: Approval without reviewer
    await runTest(
        "Approval without reviewer details",
        {
            ...validApplication,
            status: "Approved"
        },
        false,
        "reviewedBy"
    );

    // Test 10: Rejection without reason
    await runTest(
        "Rejection without reason",
        {
            ...validApplication,
            status: "Rejected",
            reviewedBy: new mongoose.Types.ObjectId(),
            reviewedAt: new Date()
        },
        false,
        "rejectionReason"
    );

    // Test 11: Revocation without details
    await runTest(
        "Revocation without required details",
        {
            ...validApplication,
            status: "Revoked",
            reviewedBy: new mongoose.Types.ObjectId(),
            reviewedAt: new Date()
        },
        false,
        "revokedBy"
    );

    // ==========================================
    // FINAL TEST REPORT
    // ==========================================

    console.log("\n====================================");
    console.log("FINAL TEST REPORT");
    console.log("====================================");

    console.log(`Total Tests: ${passed + failed}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);

    const percentage =
        (passed / (passed + failed)) * 100;

    console.log(
        `Success Rate: ${percentage.toFixed(2)}%`
    );

    if (failed === 0) {

        console.log("\nAll validation tests passed!");

    } else {

        console.log("\nSome validation tests failed.");
        process.exitCode = 1;
    }
}

runAllTests().catch((error) => {
    console.error("Unexpected test error:", error.message);
    process.exitCode = 1;
});
