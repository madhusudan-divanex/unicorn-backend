import mongoose, { Schema } from "mongoose";
import { type } from "os";

const withdrawSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true,index:true
    },
    method: {
        type: String,
        enum:['bank','upi'],
        required: true
    },
    amount: {
        type: Number,
    },
    upiId:{
        type:String
    },
    accountNumber: {
        type: String,
    },
    ifscCode: {
        type: String,
    },
   
    holderName: {
        type: String,
    },
    comments:{
        type:String
    },
    netAmount:{
        type:Number
    },
    currency:{
        type:String,
    },
    status:{
        type:String,
        enum:['pending','approve','reject','complete'],
        default:'pending'
    },
    customId:String,
    type:{type:String,enum:['affiliate','user'],default:'user'}
   
}, { timestamps: true });
withdrawSchema.pre("save", async function (next) {
  if (this.customId) return next();

  try {
    while (true) {
      const id = Math.floor(100000 + Math.random() * 900000).toString();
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
const Withdraw = mongoose.model('withdraw', withdrawSchema);
export default Withdraw;
