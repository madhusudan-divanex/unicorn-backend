import mongoose, { Schema } from "mongoose";

const readSchema=new Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'user'
    },
    notificationId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'notification'
    },
},{timestamps:true})

const ReadNotification=mongoose.model('read-notifcation',readSchema)
export default ReadNotification