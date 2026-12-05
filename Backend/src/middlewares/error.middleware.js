/**
 * @description Centralized error handler. Express 5 auto-forwards rejected
 * promises from async route handlers here, so this is the single place that
 * turns any thrown/rejected error into a consistent JSON response instead of
 * Express's default HTML error page.
 */
function errorHandler(err, req, res, next) {

    console.error(err)

    if (err.name === "ValidationError") {
        return res.status(400).json({
            message: "Validation failed",
            errors: Object.values(err.errors).map(e => e.message)
        })
    }

    if (err.code === 11000) {
        return res.status(400).json({
            message: "A record with this value already exists."
        })
    }

    if (err.name === "MulterError") {
        return res.status(400).json({
            message: err.message
        })
    }

    if (String(err.message || "").includes("User location is not supported")) {
        return res.status(503).json({
            message: "The AI service isn't available from this location with the current model. Try changing GEMINI_MODEL in the backend .env."
        })
    }

    const rawStatus = err.statusCode || err.status
    const status = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500

    const debug = process.env.DEBUG_ERRORS === "true"

    let message = err.message
    if (status === 500) {
        message = debug
            ? `Server error: ${err.message}`
            : "Something went wrong. Please try again."
    }

    res.status(status).json({ message })
}

function notFoundHandler(req, res) {
    res.status(404).json({ message: "Route not found." })
}

module.exports = { errorHandler, notFoundHandler }