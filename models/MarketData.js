import mongoose from "mongoose";

const marketSchema = new mongoose.Schema({
  symbol: String,
  marketType: {
    type: String,
    enum: ["otc", "stock", "crypto", "forex"]
  },
  price: Number,
  change: Number,
  changePercent: Number,
  profit: Number,
  fiveMinute: Number,
}, { timestamps: true });

const MarketData=mongoose.model("MarketData", marketSchema);
export default MarketData