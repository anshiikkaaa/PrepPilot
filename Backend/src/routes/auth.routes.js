const express = require("express")
const authController = require("../controllers/auth.controller")
const authMiddleware = require("../middlewares/auth.middleware")
const { authLimiter } = require("../middlewares/rateLimit.middleware")

const authRouter = express.Router()

/**
 * @route POST /api/auth/register
 * @description Register a new user
 * @access Public
 */
authRouter.post("/register", authLimiter, authController.registerUserController)


/**
 * @route POST /api/auth/login
 * @description login user with email and password, optional { rememberMe: true } for a 30-day session
 * @access Public
 */
authRouter.post("/login", authLimiter, authController.loginUserController)


/**
 * @route POST /api/auth/logout
 * @description clear token from user cookie and add the token in blacklist
 * @access public
 */
authRouter.post("/logout", authController.logoutUserController)


/**
 * @route POST /api/auth/logout-all
 * @description invalidate every session for this user (all devices)
 * @access private
 */
authRouter.post("/logout-all", authMiddleware.authUser, authController.logoutAllUserController)


/**
 * @route GET /api/auth/get-me
 * @description get the current logged in user details
 * @access private
 */
authRouter.get("/get-me", authMiddleware.authUser, authController.getMeController)


/**
 * @route PATCH /api/auth/profile
 * @description update username/email
 * @access private
 */
authRouter.patch("/profile", authMiddleware.authUser, authController.updateProfileController)


/**
 * @route PATCH /api/auth/change-password
 * @description change password given the current password
 * @access private
 */
authRouter.patch("/change-password", authMiddleware.authUser, authController.changePasswordController)


module.exports = authRouter
