const userModel = require("../models/user.model")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const tokenBlacklistModel = require("../models/blacklist.model")

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const SHORT_SESSION_MS = 24 * 60 * 60 * 1000             // 1 day  (default)
const REMEMBER_ME_SESSION_MS = 30 * 24 * 60 * 60 * 1000  // 30 days ("remember me")

function getTokenCookieOptions(maxAge) {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        maxAge
    }
}

function signToken(user, maxAge) {
    return jwt.sign(
        { id: user._id, username: user.username, tokenVersion: user.tokenVersion },
        process.env.JWT_SECRET,
        { expiresIn: Math.floor(maxAge / 1000) }
    )
}

function publicUser(user) {
    return {
        id: user._id,
        username: user.username,
        email: user.email
    }
}

/**
 * @name registerUserController
 * @description register a new user, expects username, email and password in the request body
 * @access Public
 */
async function registerUserController(req, res) {

    const { username, email, password } = req.body

    if (!username || !email || !password) {
        return res.status(400).json({
            message: "Please provide username, email and password"
        })
    }

    if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({
            message: "Please provide a valid email address"
        })
    }

    if (password.length < 6) {
        return res.status(400).json({
            message: "Password must be at least 6 characters long"
        })
    }

    const isUserAlreadyExists = await userModel.findOne({
        $or: [ { username }, { email: email.toLowerCase() } ]
    })

    if (isUserAlreadyExists) {
        return res.status(400).json({
            message: "Account already exists with this email address or username"
        })
    }

    const hash = await bcrypt.hash(password, 10)

    const user = await userModel.create({
        username,
        email,
        password: hash
    })

    const maxAge = SHORT_SESSION_MS
    const token = signToken(user, maxAge)

    res.cookie("token", token, getTokenCookieOptions(maxAge))

    res.status(201).json({
        message: "User registered successfully",
        user: publicUser(user)
    })
}


/**
 * @name loginUserController
 * @description login a user, expects email and password in the request body
 * @access Public
 */
async function loginUserController(req, res) {

    const { email, password, rememberMe } = req.body

    if (!email || !password) {
        return res.status(400).json({
            message: "Please provide email and password"
        })
    }

    const user = await userModel.findOne({ email: email.toLowerCase() })

    if (!user) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password)

    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid email or password"
        })
    }

    const maxAge = rememberMe ? REMEMBER_ME_SESSION_MS : SHORT_SESSION_MS
    const token = signToken(user, maxAge)

    res.cookie("token", token, getTokenCookieOptions(maxAge))
    res.status(200).json({
        message: "User loggedIn successfully.",
        user: publicUser(user)
    })
}


/**
 * @name logoutUserController
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
async function logoutUserController(req, res) {
    const token = req.cookies.token

    if (token) {
        await tokenBlacklistModel.create({ token })
    }

    res.clearCookie("token", getTokenCookieOptions(0))

    res.status(200).json({
        message: "User logged out successfully"
    })
}


/**
 * @name logoutAllUserController
 * @description invalidate every session for this user by bumping tokenVersion,
 * so all previously issued JWTs (on any device) stop being accepted.
 * @access private
 */
async function logoutAllUserController(req, res) {
    await userModel.findByIdAndUpdate(req.user.id, { $inc: { tokenVersion: 1 } })

    const token = req.cookies.token
    if (token) {
        await tokenBlacklistModel.create({ token })
    }

    res.clearCookie("token", getTokenCookieOptions(0))

    res.status(200).json({
        message: "Logged out of all devices successfully"
    })
}


/**
 * @name getMeController
 * @description get the current logged in user details.
 * @access private
 */
async function getMeController(req, res) {

    const user = await userModel.findById(req.user.id)

    if (!user) {
        return res.status(404).json({
            message: "User not found."
        })
    }

    res.status(200).json({
        message: "User details fetched successfully",
        user: publicUser(user)
    })
}


/**
 * @name updateProfileController
 * @description update the current user's username and/or email.
 * @access private
 */
async function updateProfileController(req, res) {
    const { username, email } = req.body

    const update = {}

    if (username !== undefined) {
        if (!username.trim() || username.trim().length < 3) {
            return res.status(400).json({ message: "Username must be at least 3 characters long" })
        }
        update.username = username.trim()
    }

    if (email !== undefined) {
        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({ message: "Please provide a valid email address" })
        }
        update.email = email.toLowerCase()
    }

    if (Object.keys(update).length === 0) {
        return res.status(400).json({ message: "Nothing to update" })
    }

    const conflict = await userModel.findOne({
        _id: { $ne: req.user.id },
        $or: [
            update.username ? { username: update.username } : null,
            update.email ? { email: update.email } : null
        ].filter(Boolean)
    })

    if (conflict) {
        return res.status(400).json({ message: "Username or email already in use" })
    }

    const user = await userModel.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true })

    res.status(200).json({
        message: "Profile updated successfully",
        user: publicUser(user)
    })
}


/**
 * @name changePasswordController
 * @description change the current user's password given their current password.
 * @access private
 */
async function changePasswordController(req, res) {
    const { currentPassword, newPassword } = req.body

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Please provide current and new password" })
    }

    if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters long" })
    }

    const user = await userModel.findById(req.user.id)

    if (!user) {
        return res.status(404).json({ message: "User not found." })
    }

    const isCurrentValid = await bcrypt.compare(currentPassword, user.password)

    if (!isCurrentValid) {
        return res.status(400).json({ message: "Current password is incorrect" })
    }

    user.password = await bcrypt.hash(newPassword, 10)
    user.tokenVersion += 1 // invalidate other sessions on password change
    await user.save()

    const maxAge = SHORT_SESSION_MS
    const token = signToken(user, maxAge)
    res.cookie("token", token, getTokenCookieOptions(maxAge))

    res.status(200).json({ message: "Password changed successfully" })
}


module.exports = {
    registerUserController,
    loginUserController,
    logoutUserController,
    logoutAllUserController,
    getMeController,
    updateProfileController,
    changePasswordController
}
