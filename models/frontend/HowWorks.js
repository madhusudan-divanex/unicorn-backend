import mongoose, { Schema } from "mongoose";

const workSchema = new Schema({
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
    type:{
        type:String,
        enum:['user','partner'],
        default:'user'
    }
    
},{timestamps:true})

const HowItWork = mongoose.model('how-it-work', workSchema)

export default HowItWork