import mongoose, { Schema } from "mongoose";

const closeSchema=new Schema({
    time:{type:Number,required:true},
    symbol:{type:String,required:true},
    open:{type:String,required:true},
    high:{type:String,required:true},
    low:{type:String,required:true},
    close:{type:String,required:true}
},{timestamps:true})
const CloseTrade=mongoose.model('closeTrade',closeSchema)
export default CloseTrade