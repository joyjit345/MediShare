
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/User");

// ==========================================
// DEMO ADMINISTRATOR CONFIGURATION
// ==========================================

const ADMIN_NAME = "MediShare Admin";
const ADMIN_EMAIL = "admin@example.com";
const ADMIN_ORGANIZATION = "MediShare Administration";

// ==========================================
// CREATE ADMINISTRATOR ACCOUNT
// ==========================================

async function createAdmin() {

    try {

        console.log("\n====================================");
        console.log("MEDISHARE ADMIN ACCOUNT CREATION");
        console.log("====================================\n");

        // Validate MongoDB configuration
        if (!process.env.MONGODB_URI) {
            throw new Error("MongoDB configuration is missing.");
        }

        // Restrict script to development environment
        if (process.env.NODE_ENV !== "development") {
            throw new Error(
                "This script is restricted to development mode."
            );
        }

        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");

        // Ensure unique email index exists
        await User.createIndexes();

        // Check whether the email already exists
        const existingUser = await User.findOne({
            email: ADMIN_EMAIL
        });

        if (existingUser) {

            console.log(
                "Account already exists with this email."
            );

            console.log(
                "Existing role:",
                existingUser.role
            );

            console.log(
                "No account was created or modified."
            );

            return;
        }

        // Generate a strong random password
        const adminPassword = crypto
            .randomBytes(24)
            .toString("base64url");

        // Hash password using bcrypt
        const salt = await bcrypt.genSalt(12);

        const hashedPassword = await bcrypt.hash(
            adminPassword,
            salt
        );

        // Create administrator account
        const admin = new User({
            name: ADMIN_NAME,
            email: ADMIN_EMAIL,
            password: hashedPassword,
            role: "admin",
            organizationName: ADMIN_ORGANIZATION,
            isVerified: false
        });

        // Save administrator to MongoDB
        const savedAdmin = await admin.save();

        console.log("\n====================================");
        console.log("ADMIN CREATED SUCCESSFULLY");
        console.log("====================================");

        console.log("ID:", savedAdmin._id.toString());
        console.log("Name:", savedAdmin.name);
        console.log("Email:", savedAdmin.email);
        console.log("Role:", savedAdmin.role);

        console.log(
            "Organization:",
            savedAdmin.organizationName
        );

        console.log(
            "Organization Verified:",
            savedAdmin.isVerified
        );

        console.log("\n====================================");
        console.log("LOCAL LOGIN CREDENTIALS");
        console.log("====================================");

        console.log("Email:", ADMIN_EMAIL);
        console.log("Password:", adminPassword);

        console.log(
            "\nSave this password securely."
        );

        console.log(
            "Do not share it or commit it to GitHub."
        );

    } catch (error) {

        if (error.code === 11000) {

            console.error(
                "Account already exists. No duplicate created."
            );

        } else {

            console.error(
                "Administrator creation failed:",
                error.name
            );
        }

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

        console.log("\nMongoDB disconnected.");
    }
}

createAdmin().catch((error) => {

    console.error(
        "Unexpected script error:",
        error.name
    );

    process.exitCode = 1;
});
