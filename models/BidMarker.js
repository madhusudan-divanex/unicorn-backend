import mongoose, { Schema } from "mongoose";

const markerSchema = new Schema({
    pair: String,
    time: String,
    price: String,
    direction: String,
    currency: String,
    amount: Number,
    duration: String,
    startTime: String,
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
   tradeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'join-trade',
        required: true
    },

}, { timestamps: true })

const BidMarker = mongoose.model("bid-marker", markerSchema)
export default BidMarker