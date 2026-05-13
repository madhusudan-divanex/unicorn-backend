import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema({
    image: {
        type: String,
        required: true
    },
    heading: {
        type: String,
        required: true
    },
    subHeading: {
        type: String,
        required:true,
    },
    hindiHeading: {
        type: String,
        required: true
    },
    hindiSubHeading: {
        type: String,
        required:true,
    },
},{timestamps:true})

const PartnerCategory = mongoose.model('partner-category', reviewSchema)

export default PartnerCategory