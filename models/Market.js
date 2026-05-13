import mongoose, { Schema } from "mongoose";
import { type } from "os";

const marketSchema=new Schema({
    photo:{
        type:String,
        required:true
    },
    name:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    hindiName:{
        type:String,
        required:true
    },
    hindiDescription:{
        type:String,
        required:true
    },
    walletType:{
        type:String,
        required:true
    },
    amount:{
        type:Number,
        required:true
    },
    promoCode:[String]
},{timestamps:true})

const Market=mongoose.model('market',marketSchema)
export default Market