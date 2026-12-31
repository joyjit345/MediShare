
const VALID_ROLES = ["donor", "ngo", "admin"];

const authorizeRoles = (...allowedRoles) => {

    // Validate middleware configuration
    if (
        allowedRoles.length === 0 ||
        allowedRoles.some(
            (role) => !VALID_ROLES.includes(role)
        )
    ) {
        throw new Error(
            "Invalid role authorization configuration."
        );
    }

    return (req, res, next) => {

        // Check whether the user is authenticated
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        // Check whether the user's role is allowed
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message:
                    "Access denied. Insufficient permissions."
            });
        }

        // User has the required role
        return next();
    };
};

module.exports = { authorizeRoles };
