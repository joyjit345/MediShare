
const mongoose = require("mongoose");

// Define the user schema
const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },

    password: {
        type: String,
        required: true,
        select: false
    },

    role: {
        type: String,
        enum: ["donor", "ngo", "admin"],
        required: true
    },

    organizationName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },

    isVerified: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

// Create the User model
const User = mongoose.model("User", userSchema);

// Export the model
module.exports = User;
