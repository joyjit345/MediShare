
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

// ==========================================
// JWT AUTHENTICATION MIDDLEWARE
// ==========================================

const protect = async (req, res, next) => {

    // 1. Read the Authorization header
    const authHeader = req.headers.authorization;

    // 2. Check whether Authorization header exists
    if (!authHeader) {
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided."
        });
    }

    // 3. Validate Bearer token format
    const match = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return res.status(401).json({
            success: false,
            message: "Invalid authorization format."
        });
    }

    // 4. Extract JWT token
    const token = match[1];

    // 5. Validate JWT configuration
    if (
        !/^[a-f0-9]{128}$/i.test(
            process.env.JWT_SECRET || ""
        )
    ) {
        console.error("Invalid JWT configuration.");

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }

    let decoded;

    try {

        // 6. Verify JWT signature and claims
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"],
                issuer: "medishare-api",
                audience: "medishare-client",
                maxAge: "1h"
            }
        );

    } catch (error) {

        // Handle expired tokens
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token expired. Please login again."
            });
        }

        // Handle invalid or tampered tokens
        return res.status(401).json({
            success: false,
            message: "Invalid token."
        });
    }

    // 7. Validate decoded token payload
    if (
        !decoded ||
        typeof decoded !== "object" ||
        typeof decoded.userId !== "string" ||
        !mongoose.isObjectIdOrHexString(decoded.userId) ||
        !Number.isInteger(decoded.iat) ||
        !Number.isInteger(decoded.exp) ||
        decoded.exp - decoded.iat !== 3600 ||
        decoded.iat > Math.floor(Date.now() / 1000)
    ) {
        return res.status(401).json({
            success: false,
            message: "Invalid token payload."
        });
    }

    try {

        // 8. Find the current user in MongoDB
        const user = await User.findById(decoded.userId)
            .select(
                "_id name email role organizationName isVerified"
            );

        // 9. Check whether the user still exists
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account no longer exists."
            });
        }

        // 10. Attach safe user details to the request
        req.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role,
            organizationName: user.organizationName,
            isVerified: user.isVerified
        };

        // 11. Continue to the protected route
        return next();

    } catch (error) {

        console.error(
            "Authentication middleware error:",
            error.name
        );

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

module.exports = { protect };
