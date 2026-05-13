// models/JoinTradeDemo.js
import mongoose, { Schema } from "mongoose";

const joinTradeDemoSchema = new Schema({
  userId: {
    type: String, // since it's anonymous, we can use sessionId or any string
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  profit: {
    type: Number,
    default: 0,
  },
  type: {
    type: String,
    enum: ['UP', 'DOWN'],
    required: true,
  },
  openPrice: {
    type: String,
    required: true,
  },
  time: {
    type: String,
    required: true,
  },
  tradePair: {
    type: String,
    required: true,
  },
  tradeTime: {
        type: Number,
        required: true
    },
 
  endTime: {
    type: Date,
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'win', 'loss'],
    default: 'pending',
  },
}, { timestamps: true });

const JoinTradeDemo = mongoose.model('join-trade-demo', joinTradeDemoSchema);
export default JoinTradeDemo;
