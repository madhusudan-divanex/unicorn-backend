import mongoose, { Schema } from "mongoose";

const notificationSchema=new Schema({
    title:{
        type:String,
        required:true
    },
    description:{
        type:String,
        required:true
    },
    hindiTitle:{
        type:String,
        required:true
    },
    hindiDescription:{
        type:String,
        required:true
    },
    photo:{
        type:String,
        required:true
    },
    releaseDate:{
        type:Date,
        required:true
    }

},{timestamps:true})

const Notification=mongoose.model('notification',notificationSchema)
export default Notification