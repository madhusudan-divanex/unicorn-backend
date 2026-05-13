import mongoose, { Schema } from "mongoose";

const promoSchema=new Schema({
    name:{
        type:String,
        required:true
    },
    bonusPercentage:{
        type:Number,
        required:true
    },
    status:{
        type:String,
        enum:['active','deactive'],
        default:'active'
    },
},{timestamps:true})
const PromoCode=mongoose.model('promo',promoSchema)

export default PromoCode