import mongoose, { Schema } from "mongoose";

const levelSchema = new Schema({
    name: {
        type: String,
        required: true
    },
    hindiName:{
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    hindiDescription: {
        type: String,
        required: true
    },
    deposit: {
        type: Number,
        required: true
    },
    rateOfReturn:{
        type: Number,
        required: true
    },
    commissionDiscount:{
        type: Number,
    },
    fundsWithdraw:{
        type: String,
        enum:['normal priority','high priority','top priority'],
        required: true
    },
    maxTradeAmount:{
        ft: Number,
        fx: Number
    },
    maxOpenPosition:{
        ft: Number,
        fx: Number
    }

}, { timestamps: true });

const Level = mongoose.model('level', levelSchema);
export default Level;
