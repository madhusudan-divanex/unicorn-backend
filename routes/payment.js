import express from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import dotenv from 'dotenv'
import User from '../models/User.js';
import PromoCode from '../models/PromoCode.js';
import Deposit from '../models/Deposit.js';
import mongoose from 'mongoose';
import Level from '../models/Level.js';
import WebsiteSetting from '../models/WebsiteSetting.js';
dotenv.config()
const razorPayRouter = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,         // don't hardcode
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Create order
async function razorpayPayment(data) {
  const { amount, currency, promoCode, method, firstName, lastName, dob } = data
  try {
    const options = {
      amount: amount * 100, // amount in paise
      currency: currency || 'INR',
      receipt: `receipt_order_${Math.random() * 1000}`,
      notes: {
        promoCode: promoCode || null,
        method: method || null,
        firstName: firstName || null,
        lastName: lastName || null,
        dob: dob || null
      }
    };

    const order = await razorpay.orders.create(options);
    return order;
  } catch (err) {
    return { error: err.message };
  }
}

// Verify payment signature
razorPayRouter.post('/verify', async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    firstName,
      lastName,
      dob,method,
    userId
  } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !userId) {
    return res.status(400).json({ success: false, message: "Missing fields" });
  }

  const secret = process.env.RAZORPAY_KEY_SECRET;

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    return res.status(400).json({ success: false, message: "Invalid signature" });
  }

  try {

    // ✅ Prevent duplicate processing
    const existingDeposit = await Deposit.findOne({
      paymentId: razorpay_payment_id
    });

    if (existingDeposit) {
      return res.status(400).json({
        success: false,
        message: "Payment already processed"
      });
    }

    // ✅ Fetch payment from Razorpay
    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (payment.status !== "captured") {
      return res.status(400).json({
        success: false,
        message: "Payment not captured"
      });
    }

    const verifiedAmount = payment.amount / 100; // Always from Razorpay
    const orderNotes = payment.notes;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Create deposit
    await Deposit.create({
      userId,
      amount: verifiedAmount,
      currency: payment.currency,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,method,
      firstName,
      lastName,
      dob,
      promoId: null
    });

    // Update wallet safely
    user.liveAmount = Number(user.liveAmount || 0) + verifiedAmount;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Payment verified securely"
    });

  } catch (err) {
    console.error("Verify error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal error"
    });
  }
});

export default razorPayRouter;
export { razorpayPayment }
