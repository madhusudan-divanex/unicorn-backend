import mongoose, { Schema } from "mongoose";

const fakePaymentSchema = new Schema({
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
        type:String,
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
}, { timestamps: true })

const FakePayment = mongoose.model('FakePayment', fakePaymentSchema)

export default FakePayment