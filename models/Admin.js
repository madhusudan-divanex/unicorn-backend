import mongoose, { Schema } from 'mongoose';
import { type } from 'os';

const adminSchema = new Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
    },
    photo: String,
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Please enter a valid email address'],
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        
    },
    authEmail: {
        type: String,
    },
    authPassword: {
        type: String,
    },
    emailService: {
        type: String
    },
    port: {
        type: Number
    },
   
}, { timestamps: true });



const Admin = mongoose.model('admin', adminSchema);

export default Admin;
