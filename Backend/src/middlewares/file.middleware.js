const multer = require("multer")

const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024 // 5MB

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_RESUME_SIZE_BYTES
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype !== "application/pdf") {
            const err = new Error("Only PDF resumes are supported.")
            err.statusCode = 400
            return cb(err)
        }
        cb(null, true)
    }
})


module.exports = upload