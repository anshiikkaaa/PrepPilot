const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const { errorHandler, notFoundHandler } = require("./middlewares/error.middleware")

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true
}))

const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")

app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

app.use(notFoundHandler)
app.use(errorHandler)

module.exports = app
