import mongoose, { Schema } from "mongoose";

const depositSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true, index: true
    },
    amount: {
        type: Number,
        required: true
    },
    transactionId: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    screenShot: {
        type: String,
        required: true
    },
    method: {
        type: String,
        required: true
    },
    notes: {
        type: String,
    },
    paymentTime: {
        type: Date,
        required: true
    },
    currency: String,
    paymentInfoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PaymentInfo',
        required: true
    },
    amountToDeposit: Number,
    status: {
        type: String,
        enum: ['pending', 'cancel', 'complete'],
        default: 'pending'
    },
    termAndCondition: {
        withRegistered: { type: Boolean, default: false },
        transactionId: { type: Boolean, default: false },
        screenshot: { type: Boolean, default: false },
        falseSubmission: { type: Boolean, default: false }
    }
}, { timestamps: true });

const Deposit = mongoose.model('deposit', depositSchema);
export default Deposit;
