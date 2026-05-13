import mongoose, { Schema } from "mongoose";

const commissionSchema=new Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required:true
    },
    affiliateId:{
        type:mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required:true
    },
    amount:{
        type:Number,
        required:true
    },
    percentage:String,
    currency:String,
    tradeId:{
        type:mongoose.Schema.Types.ObjectId,
        ref: 'join-trade',
        required:true
    },

},{timestamps:true})

const Commission=mongoose.model('commission',commissionSchema)

export default Commission