

require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");

// Target administrator account
const ADMIN_EMAIL = "admin@example.com";

async function resetAdminPassword() {

    try {

        console.log("\n====================================");
        console.log("MEDISHARE ADMIN PASSWORD RESET");
        console.log("====================================\n");

        // Restrict to development environment
        if (process.env.NODE_ENV !== "development") {
            throw new Error(
                "This script requires development mode."
            );
        }

        // Check database configuration
        if (!process.env.MONGODB_URI) {
            throw new Error(
                "MongoDB configuration is missing."
            );
        }

        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");

        // Find the exact administrator account
        const admin = await User.findOne({
            email: ADMIN_EMAIL,
            role: "admin"
        });

        if (!admin) {
            throw new Error(
                "Administrator account not found."
            );
        }

        // Generate a new secure password
        const newPassword = crypto
            .randomBytes(24)
            .toString("base64url");

        // Hash the new password
        const hashedPassword = await bcrypt.hash(
            newPassword,
            12
        );

        // Update only the administrator password
        const result = await User.updateOne(
            {
                _id: admin._id,
                email: ADMIN_EMAIL,
                role: "admin"
            },
            {
                $set: {
                    password: hashedPassword
                }
            },
            {
                runValidators: true
            }
        );

        if (result.modifiedCount !== 1) {
            throw new Error(
                "Administrator password was not updated."
            );
        }

        console.log("\n====================================");
        console.log("ADMIN PASSWORD RESET SUCCESSFULLY");
        console.log("====================================");

        console.log("Email:", ADMIN_EMAIL);
        console.log("Role: admin");

        console.log("\nNew Password:", newPassword);

        console.log(
            "\nSave the new password securely."
        );

        console.log(
            "Do not share this password with anyone."
        );

    } catch (error) {

        console.error(
            "Password reset failed:",
            error.name
        );

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

        console.log("\nMongoDB disconnected.");
    }
}

resetAdminPassword().catch((error) => {

    console.error(
        "Unexpected error:",
        error.name
    );

    process.exitCode = 1;
});
