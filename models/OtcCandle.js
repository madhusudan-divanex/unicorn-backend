import mongoose from "mongoose";

const OTCCandleSchema = new mongoose.Schema({
  symbol: String,
  time: Number,
  timeframe: Number, 
  open: Number,
  high: Number,
  low: Number,
  close: Number
},{timestamps:true});

OTCCandleSchema.index({ symbol: 1, timeframe: 1, time: 1 }, { unique: true });

export const OTCCandle = mongoose.model("OTCCandle", OTCCandleSchema);