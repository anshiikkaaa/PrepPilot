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

    const status = err.statusCode || err.status || 500

    res.status(status).json({
        message: status === 500 ? "Something went wrong. Please try again." : err.message
    })
}

function notFoundHandler(req, res) {
    res.status(404).json({ message: "Route not found." })
}

module.exports = { errorHandler, notFoundHandler }
