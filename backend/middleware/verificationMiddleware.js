
const requireVerified = (req, res, next) => {

    // Check whether the user is authenticated
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });
    }

    // Check whether the organisation is verified
    if (req.user.isVerified !== true) {
        return res.status(403).json({
            success: false,
            message:
                "Access denied. Organisation verification required."
        });
    }

    // Organisation verification passed
    return next();
};

module.exports = { requireVerified };
