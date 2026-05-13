import mongoose, { Schema } from "mongoose";

const featureSchema = new Schema({
    image: {
        type: String,
        required: true
    },
    subHeading: {
        type: String,
        required: true
    },
    hindiHeading: {
        type: String,
        required:true,
    },
    hindiSubHeading: {
        type: String,
        required: true
    },
    heading: {
        type: String,
        required:true,
    },
    value:String,
     type:{
        type:String,
        enum:['header','footer'],
        default:'header'
    }
    
},{timestamps:true})

const PartnerFeature = mongoose.model('partner-feature', featureSchema)

export default PartnerFeature