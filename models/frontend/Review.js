import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema({
    image: {
        type: String,
        required: true
    },
    reviewDesc: {
        type: String,
        required: true
    },
    hindiReviewDesc: {
        type: String,
        required: true
    },
    reviewUser: {
        type: String,
        required:true,
    },
    locationHindi:String,
    locationEnglish:String,
     type:{
        type:String,
        enum:['user','partner'],
        default:'user'
    }
    
},{timestamps:true})

const Review = mongoose.model('review', reviewSchema)

export default Review