import mongoose, { Schema } from "mongoose";

const loginSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },   
    ipAddress: {
        type: String,
        // required:true
    },    
}, { timestamps: true });

const LoginUser = mongoose.model('login-user', loginSchema);
export default LoginUser;
