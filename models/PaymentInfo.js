import mongoose from 'mongoose';

const paymentInfoSchema = new mongoose.Schema({


    description: {
        type: String,
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    qrType: String,
    qr: {
        type: String,
        trim: true
    },
    method: [{
        icon: String,
        platForm: String,
        time: String,
        detail: String
    }]
}, { timestamps: true });

const PaymentInfo = mongoose.model('PaymentInfo', paymentInfoSchema);
export default PaymentInfo