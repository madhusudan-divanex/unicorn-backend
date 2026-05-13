import mongoose, { Schema } from "mongoose";

const supportSchema = new Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required:true,
    },
    image: {
        type: String,
        required:true,
    },
    
},{timestamps:true})

const FrontendSupport = mongoose.model('frontend-support', supportSchema)

export default FrontendSupport