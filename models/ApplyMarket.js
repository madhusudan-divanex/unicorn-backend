import mongoose, { Schema } from "mongoose";

const marketSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',index:true,
        required: true
    },
    marketId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'market',
        required: true
    },
    amount: {
        type: Number,
        default: true
    },
    code: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum:['pending','success'],
        default:'pending',
    },
    
}, { timestamps: true });

const ApplyMarket = mongoose.model('apply-market', marketSchema);
export default ApplyMarket;
