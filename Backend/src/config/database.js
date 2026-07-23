const mongoose = require("mongoose")

async function connectToDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log("Connected to Database")
    }
    catch (err) {
        console.error("Failed to connect to database:", err.message)
        process.exit(1)
    }
}

mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected")
})

module.exports = connectToDB
