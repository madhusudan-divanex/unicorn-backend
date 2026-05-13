import mongoose, { Schema } from "mongoose";

const withdrawTermsSchema = new Schema({
    minDepositeAmount:{
        type:Number,
    },
    minWithdrawAmount: {
        type: Number,
        required: true
    },
    maxWithdrawAmount: {
        type: Number,
        required: true
    },
    withdrawSchedule: {
        type: String,
        enum:['daily','weekly','monthly'],
        required: true
    },
    isKycRequired:{
        type:Boolean,
        default:false
    },
    fee:{
        type:Number,
        default:0
    }
   
 
}, { timestamps: true });

const WithdrawTerms = mongoose.model('withdraw-terms',withdrawTermsSchema);
export default WithdrawTerms;
