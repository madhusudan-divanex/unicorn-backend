
import mongoose, { Schema } from "mongoose";

const joinSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    message:{
        type:String,
    },
    fileUrl: {
        type: String
    },
    fileType:{
        type:String
    },
    sender:String,
    isSeen:{type:Boolean,default:false},     
    
  
}, { timestamps: true });

const Chat = mongoose.model('chat', joinSchema);
export default Chat;
