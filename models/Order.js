import mongoose, { Schema } from "mongoose";

const orderSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true,index:true
    },
    currency:{
        type:String,
    },
    walletUse: {
        type: String,
        enum: ['live', 'demo'],
        required: true
    },
    reOrder:{
        type:Number,
        default:0
    },
    amount: {
        type: Number,
        required: true
    },
    profit: {
        type: Number,
        default:0
    },
    type: {
        type: String,
        enum: ['UP', 'DOWN'],
        required: true
    },
    openPrice: {
        type: Number,
        required: true
    },
    time: {
        type: String,
        required: true
    },   
    tradePair: {
        type: String,
        required: true
    },
    tradeTime: {
        type: Number,
        required: true
    },
    high: { type: Number, required: true },
    low: { type: Number, required: true },
    close: { type: Number, required: true },
    closingData: {
        time: { type: String,default:0 },
        symbol : { type: String,default:"" },
        open: { type: String,default:0 },
        high: { type: String,default:0 },
        low: { type: String,default:0 },
        close: { type: String,default:0 },
    },
    ipAddress: {
        type: String,
        required: true
    },
    endTime: {
        type: Date, // required for cron expiry check
        required: true,
    },
    status: {
        type: String,
        enum: ['active', 'closed', 'completed'],
        default: 'active'
    },
    closingDate:Date,
    customId:String

}, { timestamps: true });
orderSchema.pre("save", async function (next) {
  if (this.customId) return next();

  try {
    while (true) {
      const id = Math.floor(10000000 + Math.random() * 90000000).toString();
      const exists = await this.constructor.findOne({ customId: id });
      if (!exists) {
        this.customId = id;
        break;
      }
    }
    next();
  } catch (err) {
    next(err);
  }
});
const Order = mongoose.model('order', orderSchema);
export default Order;
