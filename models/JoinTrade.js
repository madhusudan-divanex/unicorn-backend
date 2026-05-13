import mongoose, { Schema } from "mongoose";

const joinSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',index:true,
        required: true
    },
    currency:{
        type:String,
    },
    walletUse: {
        type: String,
        enum: ['live', 'demo'],
        required: true
    },
    amount: {
        type: Number,
        required: true
    },
    profit: {
        type: Number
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
    profit: {
        type: Number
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
        enum: ['pending', 'win', 'loss'],
        default: 'pending'
    },
    closingDate:Date,
    customId:String,

}, { timestamps: true });
joinSchema.pre("save", async function (next) {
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
const JoinTrade = mongoose.model('join-trade', joinSchema);
export default JoinTrade;
