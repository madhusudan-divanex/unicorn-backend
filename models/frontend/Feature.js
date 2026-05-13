import mongoose, { Schema } from "mongoose";

const featureSchema = new Schema({
    icon: {
        type: String,
        required: true
    },
    subHeading: {
        type: String,
        required: true
    },
    heading: {
        type: String,
        required:true,
    },
    description:{
        type:String,
        required:true
    },
    hindiSubHeading: {
        type: String,
        required: true
    },
    hindiHeading: {
        type: String,
        required:true,
    },
    hindiDescription:{
        type:String,
        required:true
    }
    
},{timestamps:true})

const Feature = mongoose.model('feature', featureSchema)

export default Feature