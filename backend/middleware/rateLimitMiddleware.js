
const { rateLimit } = require("express-rate-limit");

// ==========================================
// GENERAL API RATE LIMIT
// ==========================================

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many requests. Please try again later."
    }
});

// ==========================================
// LOGIN RATE LIMIT
// ==========================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    skipSuccessfulRequests: true,

    message: {
        success: false,
        message: "Too many login attempts. Please try again after 15 minutes."
    }
});

// ==========================================
// REGISTRATION RATE LIMIT
// ==========================================

const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 10,

    standardHeaders: "draft-8",
    legacyHeaders: false,

    message: {
        success: false,
        message: "Too many registration attempts. Please try again later."
    }
});

// ==========================================
// EXPORT MIDDLEWARE
// ==========================================

module.exports = {
    apiLimiter,
    loginLimiter,
    registerLimiter
};
