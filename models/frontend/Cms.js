import mongoose, { Schema } from "mongoose";

const cmsSchema=new Schema({
    page:{
        type:String,
        emum:['terms-of-services','privacy-policy'],
        required:true
    },
    content:{
        type:String,
        required:true
    },
    hindiContent:{
        type:String,
        required:true
    },
    
},{timestamps:true})

const CMS=mongoose.model('cms',cmsSchema)
export default CMS;