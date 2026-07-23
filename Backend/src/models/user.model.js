const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: [ true, "username already taken" ],
        required: [ true, "username is required" ],
        trim: true,
        minlength: [ 3, "username must be at least 3 characters long" ]
    },

    email: {
        type: String,
        unique: [ true, "Account already exists with this email address" ],
        required: [ true, "email is required" ],
        trim: true,
        lowercase: true
    },

    password: {
        type: String,
        required: [ true, "password is required" ],
        minlength: [ 6, "password must be at least 6 characters long" ]
    },

    // Incremented on "logout everywhere" / password change so previously
    // issued JWTs (which embed the version at sign time) stop being valid.
    tokenVersion: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
})

const userModel = mongoose.model("users", userSchema)

module.exports = userModel
