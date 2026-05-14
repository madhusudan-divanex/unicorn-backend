import mongoose, { Schema } from "mongoose";

const settingSchema = new Schema({
    minTradeAmount: {
        type: Number,
        required: true
    },
    // maxTradeAmount: {
    //     type: Number,
    //     required: true
    // },
    profitPercent: {
        type: Number,
        required: true
    },
    demoAmount: {
        type: Number,
        required: true
    },
    firstBonus: {
        type: Number,
        required: true
    },
    depositBonus: {
        type: Number
    },
    dollerToInr: {
        type: String,
        required: true
    },
    commission: Number

}, { timestamps: true })

const WebsiteSetting = mongoose.model('website-setting', settingSchema)

export default WebsiteSetting