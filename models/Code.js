import mongoose, { Schema } from "mongoose";

const codeSchema=new Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        required:true
    },
    code:{
        type:String,
        required:true
    }
},{timestamps:true})

const Code=mongoose.model('code',codeSchema)

export default Code