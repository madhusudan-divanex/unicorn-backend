import mongoose, { Schema } from "mongoose";
const requestSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },   
    attachment: {
        type: String,
        default: true
    }, 
    subject: {
        type: String,
        required: true
    },
    issue: {
        type: String,
        required: true
    },
    status:{
        type:String,
        enum:['pending','solved','reject'],
        default:'pending',
    }

}, { timestamps: true });

const Request = mongoose.model('request', requestSchema);
export default Request;
