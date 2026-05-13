import mongoose, { Schema } from "mongoose";

const kycSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    type: {
        type: String,
        default: true
    },
    document: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum:['pending','verify','reject'],
        default:'pending',
    },
    
}, { timestamps: true });

const Kyc = mongoose.model('kyc', kycSchema);
export default Kyc;
