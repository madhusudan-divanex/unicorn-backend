import mongoose from "mongoose"
import JoinTrade from "../models/JoinTrade.js";

async function connectToDb() {
    try {
        await mongoose.connect(process.env.MONGO_URL)
        console.log("✅ connected to db successfull")
    } catch (error) {
        console.log(error)
    }
}

export default connectToDb