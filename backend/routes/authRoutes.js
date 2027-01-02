
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ==========================================
// IMPORT AUTHENTICATION MIDDLEWARE
// ==========================================

const {
    protect
} = require("../middleware/authMiddleware");

// ==========================================
// IMPORT RATE LIMIT MIDDLEWARE
// ==========================================

const {
    loginLimiter,
    registerLimiter
} = require("../middleware/rateLimitMiddleware");

const router = express.Router();

// ==========================================
// 1. USER REGISTRATION API
// POST /api/auth/register
// ==========================================

router.post("/register", registerLimiter, async (req, res) => {

    try {

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body."
            });
        }

        const {
            name,
            email,
            password,
            role,
            organizationName
        } = req.body;

        const fields = [
            name,
            email,
            password,
            role,
            organizationName
        ];

        // Validate required fields

        if (
            fields.some(
                field =>
                    typeof field !== "string" ||
                    field.trim() === ""
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required and must be strings."
            });
        }

        // Normalize email

        const normalizedEmail =
            email.trim().toLowerCase();

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        // Validate password length

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters and must not exceed 72 bytes."
            });
        }

        // Prevent public admin registration

        if (!["donor", "ngo"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Registration is allowed only for donor and ngo roles."
            });
        }

        // Prevent unauthorized account verification

        if (
            req.body.isVerified !== undefined &&
            req.body.isVerified !== false
        ) {
            return res.status(400).json({
                success: false,
                message: "New accounts must be unverified."
            });
        }

        // Check whether email already exists

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        // Hash password

        const salt = await bcrypt.genSalt(12);

        const hashedPassword = await bcrypt.hash(
            password,
            salt
        );

        // Create new user

        const user = new User({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role,
            organizationName: organizationName.trim(),
            isVerified: false
        });

        const savedUser = await user.save();

        // Return safe user information

        return res.status(201).json({
            success: true,
            message: "User registered successfully!",
            user: {
                id: savedUser._id,
                name: savedUser.name,
                email: savedUser.email,
                role: savedUser.role,
                organizationName: savedUser.organizationName,
                isVerified: savedUser.isVerified,
                createdAt: savedUser.createdAt
            }
        });

    } catch (error) {

        // Handle duplicate email registration

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        // Handle database validation errors

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        console.error(
            "Registration error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });

    }

});

// ==========================================
// 2. USER LOGIN API
// POST /api/auth/login
// ==========================================

router.post("/login", loginLimiter, async (req, res) => {

    try {

        if (
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid request body."
            });
        }

        const {
            email,
            password
        } = req.body;

        // Validate required credentials

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            email.trim() === "" ||
            password.trim() === ""
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        // Validate password length

        if (
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid password length."
            });
        }

        // Normalize email

        const normalizedEmail =
            email.trim().toLowerCase();

        const emailRegex =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        // Find user and retrieve password hash

        const user = await User.findOne({
            email: normalizedEmail
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Compare submitted password with stored hash

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Validate JWT configuration

        if (
            !/^[a-f0-9]{128}$/i.test(
                process.env.JWT_SECRET || ""
            ) ||
            process.env.JWT_EXPIRES_IN !== "1h"
        ) {

            console.error(
                "Invalid JWT configuration."
            );

            return res.status(500).json({
                success: false,
                message: "Internal server error."
            });

        }

        // Generate JWT

        const token = jwt.sign(
            {
                userId: user._id.toString()
            },
            process.env.JWT_SECRET,
            {
                algorithm: "HS256",
                expiresIn: process.env.JWT_EXPIRES_IN,
                issuer: "medishare-api",
                audience: "medishare-client"
            }
        );

        // Return token and safe user information

        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token: token,
            tokenType: "Bearer",
            expiresIn: 3600,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                organizationName: user.organizationName,
                isVerified: user.isVerified
            }
        });

    } catch (error) {

        console.error(
            "Login error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });

    }

});

// ==========================================
// 3. GET AUTHENTICATED USER PROFILE
// GET /api/auth/me
// Protected Route
// ==========================================

router.get("/me", protect, (req, res) => {

    return res.status(200).json({
        success: true,
        message: "User profile retrieved successfully!",
        user: req.user
    });

});

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
