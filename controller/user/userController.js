import Deposit from "../../models/Deposit.js"
import Request from "../../models/Request.js"
import User from "../../models/User.js"
import UserSetting from "../../models/UserSetting.js"
import fs from 'fs'
import Withdraw from "../../models/Withdraw.js"
import Kyc from "../../models/Kyc.js"
import Feature from "../../models/frontend/Feature.js"
import JoinTrade from "../../models/JoinTrade.js"
import Level from "../../models/Level.js"
import mongoose from "mongoose"
import JoinTournament from "../../models/JoinTournament.js"
import WithdrawTerms from "../../models/WithdrawTerms.js"
import PromoCode from "../../models/PromoCode.js"
import ApplyMarket from "../../models/ApplyMarket.js"
import Market from "../../models/Market.js"
import Admin from "../../models/Admin.js"
import ReadNotification from "../../models/ReadNotification.js"
import JoinTradeDemo from "../../models/DemoTrade.js"
import WebsiteSetting from "../../models/WebsiteSetting.js"
import { razorpayPayment } from "../../routes/payment.js"
import Order from "../../models/Order.js"
import axios from "axios"
import CloseTrade from "../../models/CloseTrade.js"
import Commission from "../../models/Commission.js"
import BidMarker from "../../models/BidMarker.js"
import { emitTradeActivity } from "../../helper/tradeHelper.js"
import { io } from "../../index.js"
import PaymentInfo from "../../models/PaymentInfo.js"
import FakePayment from "../../models/FakePayment.js"

async function getUserController(req, res) {
    const id = req.user.id;

    try {
        console.time("db");
        const isUser = await User.findById(id).select('-password -googleId -fcmToken').lean()
        console.timeEnd("db");
        if (!isUser) {
            return res.status(200).json({ message: 'user not exists', success: false });
        }
        return res.status(200).json({
            message: 'user fetched',
            success: true,
            user: isUser
        });

    } catch (error) {
        console.log("errt", error)
        return res.status(200).json({ message: error.message, success: false });
    }
}
async function getUserDataController(req, res) {
    const id = req.user.id;

    try {
        const [
            findUser,
            userSetting,
            userTrade,
            userTournament,
            totalUserTrade,
            totalUserOrder,
            userOrder,
            userKyc,
            userRead,
            myRefferals
        ] = await Promise.all([
            User.findById(id).select('-password -googleId').populate('levelId').lean(),
            UserSetting.findOne({ userId: id }).lean(),
            JoinTrade.find({ userId: id }).limit(10).sort({ createdAt: -1 }).lean(),
            JoinTournament.find({ userId: id }).sort({ createdAt: -1 }).populate('tournamentId').lean(),
            JoinTrade.countDocuments({ userId: id }),
            Order.countDocuments({ userId: id }),
            Order.find({ userId: id }).limit(10).sort({ createdAt: -1 }).lean(),
            Kyc.findOne({ userId: id }).lean(),
            ReadNotification.find({ userId: id }).lean(),
            User.countDocuments({ referedBy: id })
        ]);

        if (!findUser) {
            return res.status(200).json({ message: 'user not exists', success: false });
        }


        return res.status(200).json({
            message: 'user fetched',
            success: true,
            user: findUser,
            userSetting: userSetting || {},
            userTrade,
            userTournament,
            totalUserTrade,
            totalUserOrder,
            userOrder,
            userKyc,
            userRead,
            myRefferals,
        });

    } catch (error) {
        console.log("errt", error)
        return res.status(200).json({ message: error.message, success: false });
    }
}
async function updateUserController(req, res) {
    const { isKycVerify, email, dob, currency, country, phone, photo, nickName, lastName, aadhar, address, liveAmount, demoAmount, status } = req.body;
    const userId = req.user.id
    const userPhoto = req.files?.["photo"]?.[0] || null;
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'user not exist', success: false })
        }
        const isUnique = await User.findOne({ nickName, _id: { $ne: userId } });
        if (isUnique) {
            return res.status(200).json({ message: 'nick name must be unique', success: false });
        }
        if (userPhoto && findUser.photo) {
            const oldImagePath = findUser.photo;
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }
        const updateUser = await User.findByIdAndUpdate(userId, {
            photo: userPhoto?.path || photo, email, isKycVerify, dob, currency, status, country, liveAmount, demoAmount, address, phone, nickName, lastName, aadhar
        }, { new: true })
        if (updateUser) {
            return res.status(200).json({ message: "user updated", success: true })
        }
        return res.status(200).json({ message: 'user data not updated', success: false })
    } catch (error) {
        if (userPhoto && fs.existsSync(userPhoto.path)) {
            fs.unlinkSync(userPhoto.path);
        }
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function updateUserSettingController(req, res) {
    const { language, timezone, enterToPlatform, withdrawFund } = req.body;
    const userId = req.user.id
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'user not exist', success: false })
        }
        const userSetting = await UserSetting.findOne({ userId })
        if (userSetting) {
            const updateUser = await UserSetting.findByIdAndUpdate(userSetting._id, {
                language, timezone, enterToPlatform, withdrawFund
            }, { new: true })
            if (updateUser) {
                return res.status(200).json({ message: "user setting updated", success: true })
            }
            return res.status(200).json({ message: 'Error occured in user setting', success: false })
        }
        else {
            const addSetting = await UserSetting.create({ userId, language, timezone, enterToPlatform, withdrawFund })
            if (addSetting) {
                return res.status(200).json({ message: "user setting updated", success: true })
            }
            return res.status(200).json({ message: 'Error occured in user setting', success: false })
        }
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function depositAmountController(req, res) {
    const { promoCode, amount, firstName, lastName, dob, method } = req.body;
    const userId = req.user.id
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'user not exist', success: false })
        }
        const currency = findUser.currency || 'usd'
        let bonus = 0;
        let promoId = null;
        if (promoCode) {
            const findPromo = await PromoCode.findOne({ name: promoCode });
            if (findPromo) {
                const alreadyUsed = await Deposit.findOne({ userId, promoId })
                if (alreadyUsed) {
                    return res.status(200).json({ message: 'Coupon already used', success: false })
                }
                else {
                    promoId = findPromo._id
                    bonus = (amount * findPromo.bonusPercentage) / 100;
                    findUser.demoAmount = (findUser.demoAmount || 0) + bonus;
                }
            }
            else {
                return res.status(200).json({ message: 'invalid promo code', success: false })
            }
        }
        const userDeposit = await Deposit.create({ userId, promoId, currency, amount, method, firstName, lastName, dob })
        if (userDeposit) {
            findUser.liveAmount = Number(findUser.liveAmount || 0) + Number(amount);
            await findUser.save();
            const totalDeposit = await Deposit.aggregate([
                { $match: { userId: new mongoose.Types.ObjectId(userId) } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: "$amount" }
                    }
                }
            ]);
            const total = totalDeposit[0]?.total || 0;
            const findLevel = await Level.findOne({ deposit: { $lte: total } }).sort({ deposit: -1 });
            if (findLevel) {
                findUser.levelId = findLevel._id;
                await findUser.save();
            }
            const order = await razorpayPayment(amount, currency?.toUpperCase())
            if (order?.id) {
                return res.status(200).json({ order, success: true });
            }
            return res.status(200).json({ message: "Order creation failed", success: false });
            return res.status(200).json({ message: "amount deposit successfully", success: true })
        }
        else {
            return res.status(200).json({ message: 'amount not deposit ', success: false })
        }
    } catch (error) {
        console.log(error)
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function depositInitiateController(req, res) {
    const { amount, promoCode, method, firstName, lastName, dob } = req.body;
    const userId = req.user.id
    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const user = await User.findById(userId).session(session);
        if (!user) {
            await session.abortTransaction();
            return res.status(200).json({ message: 'User not found', success: false });
        }

        const currency = user.currency?.toUpperCase() || 'INR';
        if (currency !== 'INR') {
            await session.abortTransaction();
            return res.status(200).json({ message: 'Only INR supported in test mode', success: false });
        }

        let promo;
        if (promoCode) {
            promo = await PromoCode.findOne({ name: promoCode }).session(session);
            if (!promo) {
                await session.abortTransaction();
                return res.status(200).json({ message: 'Invalid promo code', success: false });
            }

            const alreadyUsed = await Deposit.findOne({ userId, promoId: promo._id }).session(session);
            if (alreadyUsed) {
                await session.abortTransaction();
                return res.status(200).json({ message: 'Promo code already used', success: false });
            }
        }

        // 🔹 Create Razorpay order
        const order = await razorpayPayment(req.body);
        if (!order?.id) {
            await session.abortTransaction();
            return res.status(200).json({ message: 'Failed to create order', success: false });
        }

        // 🔹 Optional: Create a Deposit record here (pending) 
        // await Deposit.create([{ userId, amount, method, promoId: promo?._id, status: 'pending' }], { session });

        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ order, success: true });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        console.error("Error in depositInitiateController:", error);
        return res.status(500).json({ message: error.message, success: false });
    }
}

async function depositByScreenshotController(req, res) {
    const { name, amount, transactionId, notes, paymentTime, method } = req.body;
    const termAndCondition = JSON.parse(req.body.termAndCondition)
    const userId = req.user.id
    const screenshot = req?.file ? req.file.path : null;
    if (!screenshot) {
        return res.status(200).json({ message: 'Screenshot is required', success: false });
    }
    if (isNaN(amount) || amount <= 0) {
        if (fs.existsSync(screenshot)) {
            fs.unlinkSync(screenshot);
        }
        return res.status(200).json({ message: 'Invalid amount', success: false });
    }
    if (!transactionId || typeof transactionId !== "string") {
        return res.status(400).json({
            message: "Transaction ID is required",
            success: false,
        });
    }

    // remove spaces
    const cleanTxnId = transactionId.trim();

    // length check (min 6, max 50 — tu change kar sakta hai)
    if (cleanTxnId.length < 6 || cleanTxnId.length > 50) {
        return res.status(400).json({
            message: "Invalid Transaction ID length",
            success: false,
        });
    }

    // format check (only letters + numbers)
    const txnRegex = /^[a-zA-Z0-9]+$/;

    if (!txnRegex.test(cleanTxnId)) {
        return res.status(400).json({
            message: "Transaction ID must be alphanumeric",
            success: false,
        });
    }
    if (!termAndCondition.withRegistered || !termAndCondition.transactionId || !termAndCondition.screenshot || !termAndCondition.falseSubmission) {
        return toast.error("Please accept all the terms and conditions")
    }
    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const user = await User.findById(userId).session(session);
        if (!user) {
            await session.abortTransaction();
            return res.status(200).json({ message: 'User not found', success: false });
        }
        const isAlreadyUsed =
            await Deposit.findOne({ transactionId }).session(session) ||
            await FakePayment.findOne({ transactionId }).session(session);
        const paymentInfo = await PaymentInfo.findOne().sort({ createdAt: -1 }).session(session);
        if (isAlreadyUsed) {
            const isThatUser = await FakePayment.find({ userId }).session(session)
            if (isThatUser?.length > 2) {
                user.status = "suspend"
                await user.save({ session })
            } else {
                await FakePayment.create([{
                    userId, termAndCondition,
                    amount, currency: user.currency || 'usd',
                    transactionId,
                    paymentInfoId: paymentInfo?._id,
                    name, notes, paymentTime, method,
                    screenShot: screenshot
                }], { session })

            }
            await session.commitTransaction();
            session.endSession();

            return res.status(200).json({ message: "Transaction id is already existis", success: false });
        }
        const deposit = await Deposit.create([{
            userId, termAndCondition,
            amount, currency: user.currency || 'usd',
            transactionId,
            paymentInfoId: paymentInfo?._id,
            name, notes, paymentTime, method,
            screenShot: screenshot
        }], { session });


        await session.commitTransaction();
        session.endSession();

        return res.status(200).json({ deposit, success: true });

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        if (screenshot && fs.existsSync(screenshot)) {
            fs.unlinkSync(screenshot);
        }
        console.error("Error in depositInitiateController:", error);
        return res.status(500).json({ message: error.message, success: false });
    }
}

async function withdrawAmountController(req, res) {
    try {
        const result = await withTransaction(async (session) => {
            const {
                amount, method,
                accountNumber, ifscCode,
                holderName, upiId
            } = req.body;
            const userId = req.user.id

            // 🔹 Fetch user
            const user = await User.findById(userId).session(session);
            if (!user) throw new Error("User does not exist");

            // 🔹 Fetch withdraw terms, level, and website settings
            const [withdrawTerm, lvlData, websiteData] = await Promise.all([
                WithdrawTerms.findOne().sort({ createdAt: -1 }).session(session),
                Level.findById(user.levelId).session(session),
                WebsiteSetting.findOne().sort({ createdAt: -1 }).session(session)
            ]);

            const currency = user.currency || 'usd';
            let feePercentage = withdrawTerm?.fee || 0;

            // 🔹 Fee calculation with level discount
            let feeAmount = (amount * feePercentage) / 100;
            if (lvlData) {
                const discountMultiplier = (100 - (lvlData.commissionDiscount || 0)) / 100;
                feeAmount = feeAmount * discountMultiplier;
            }
            feeAmount = Math.round(feeAmount * 100) / 100;
            const netAmount = amount - feeAmount;

            const exchangeRate = Number(websiteData?.dollerToInr) || Number(process.env.USD_TO_INR);
            const finalAmount = currency === 'usd' ? amount : amount / exchangeRate;

            // 🔹 Balance check
            if (finalAmount > user.liveAmount) throw new Error("Insufficient balance");

            // 🔹 KYC check
            if (withdrawTerm?.isKycRequired && !user.isKycVerify) {
                throw new Error("Please verify your KYC");
            }

            // 🔹 Withdraw schedule check
            const lastWithdraw = await Withdraw.findOne({ userId }).sort({ createdAt: -1 }).session(session);
            if (lastWithdraw && withdrawTerm?.withdrawSchedule) {
                const now = new Date();
                const lastDate = new Date(lastWithdraw.createdAt);

                let isWithinSchedule = false;
                let nextPaymentDate = null;

                switch (withdrawTerm.withdrawSchedule) {
                    case 'daily':
                        isWithinSchedule = now.toDateString() === lastDate.toDateString();
                        nextPaymentDate = new Date(lastDate);
                        nextPaymentDate.setDate(lastDate.getDate() + 1);
                        break;
                    case 'weekly':
                        isWithinSchedule = getWeekNumber(now) === getWeekNumber(lastDate) &&
                            now.getFullYear() === lastDate.getFullYear();
                        nextPaymentDate = new Date(lastDate);
                        nextPaymentDate.setDate(lastDate.getDate() + 7);
                        break;
                    case 'monthly':
                        isWithinSchedule = now.getMonth() === lastDate.getMonth() &&
                            now.getFullYear() === lastDate.getFullYear();
                        nextPaymentDate = new Date(lastDate);
                        nextPaymentDate.setMonth(lastDate.getMonth() + 1);
                        break;
                }

                if (isWithinSchedule) {
                    throw new Error(`${withdrawTerm.withdrawSchedule} payment allowed. Please withdraw after ${nextPaymentDate.toLocaleDateString()}`);
                }
            }

            // 🔹 Create withdraw entry
            await Withdraw.create([{
                userId,
                currency,
                amount,
                netAmount,
                method,
                accountNumber,
                ifscCode,
                holderName,
                upiId
            }], { session });

            // 🔹 Deduct wallet atomically
            await User.updateOne(
                { _id: userId },
                { $inc: { liveAmount: -amount } },
                { session }
            );

            return { success: true };
        });

        return res.json({ message: "Amount withdrawn successfully", ...result });

    } catch (error) {
        console.error(error);
        return res.json({ message: error.message, success: false });
    }
}
async function affiliateWithdrawAmountController(req, res) {
    const { amount, method, accountNumber, ifscCode, holderName, upiId } = req.body;
    const userId = req.user.id

    try {
        const result = await withTransaction(async (session) => {

            const user = await User.findById(userId).session(session);
            if (!user) throw new Error("User does not exist");

            const withdrawTerm = await WithdrawTerms.findOne().sort({ createdAt: -1 }).session(session);
            const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 }).session(session);

            const currency = user.currency || "usd";
            const exchangeRate = Number(websiteData.dollerToInr) || Number(process.env.USD_TO_INR);
            const finalAmount = currency === "usd" ? amount : amount / exchangeRate;

            if (finalAmount > (user.commissionAmount || 0)) throw new Error("Insufficient amount");

            // 🔹 Withdraw schedule check
            const lastWithdraw = await Withdraw.findOne({ userId }).sort({ createdAt: -1 }).session(session);

            if (lastWithdraw && withdrawTerm?.withdrawSchedule) {
                const now = new Date();
                const lastDate = new Date(lastWithdraw.createdAt);

                let isWithinSchedule = false;
                let nextPaymentDate = null;

                switch (withdrawTerm.withdrawSchedule) {
                    case "daily":
                        isWithinSchedule = now.toDateString() === lastDate.toDateString();
                        nextPaymentDate = new Date(lastDate);
                        nextPaymentDate.setDate(lastDate.getDate() + 1);
                        break;
                    case "weekly":
                        isWithinSchedule = getWeekNumber(now) === getWeekNumber(lastDate) &&
                            now.getFullYear() === lastDate.getFullYear();
                        nextPaymentDate = new Date(lastDate);
                        nextPaymentDate.setDate(lastDate.getDate() + 7);
                        break;
                    case "monthly":
                        isWithinSchedule = now.getMonth() === lastDate.getMonth() &&
                            now.getFullYear() === lastDate.getFullYear();
                        nextPaymentDate = new Date(lastDate);
                        nextPaymentDate.setMonth(lastDate.getMonth() + 1);
                        break;
                }

                if (isWithinSchedule) {
                    throw new Error(`${withdrawTerm.withdrawSchedule.charAt(0).toUpperCase() + withdrawTerm.withdrawSchedule.slice(1)} payment allowed. Please withdraw after ${nextPaymentDate.toLocaleDateString()}`);
                }
            }

            // 🔹 Create Withdraw
            const netAmount = amount; // for affiliates, fee might not apply
            await Withdraw.create([{
                userId,
                currency,
                amount,
                netAmount,
                method,
                accountNumber,
                ifscCode,
                holderName,
                upiId,
                type: "affiliate"
            }], { session });

            // 🔹 Deduct commission atomically
            user.commissionAmount = (user.commissionAmount || 0) - amount;
            await user.save({ session });

            return { success: true };
        });

        return res.json({ message: "Amount withdrawn successfully", ...result });

    } catch (error) {
        return res.json({ message: error.message, success: false });
    }
}
async function getUserRequestController(req, res) {
    const id = req.params.id
    try {
        const findUser = await User.findById(id)
        if (findUser.length == 0) {
            return res.status(200).json({ message: 'user not exists', success: false })
        }
        const userRequest = await Request.find({ userId: id }) || []
        return res.status(200).json({ message: 'user request fetched', userRequest, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getUserTransactionController(req, res) {
    const userId = req.params.id
    try {
        const limit = 10;
        const page = req.query.page
        const skip = page * limit
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exists', success: false })
        }
        const findDeposit = await Deposit.find({ userId }).sort({ createdAt: -1 }).lean() || []
        const findWithdraw = await Withdraw.find({ userId }).sort({ createdAt: -1 }).lean() || []
        const filteredDeposit = findDeposit.map(item => ({
            ...item,
            type: 'deposit'
        }))
        const filteredWithdraw = findWithdraw.map(item => ({
            ...item,
            type: 'withdraw'
        }))
        const allTransactions = [...filteredDeposit, ...filteredWithdraw];
        allTransactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        if (allTransactions.length == 0) {
            return res.status(200).json({ message: 'Transaction not found', success: false })
        }
        return res.status(200).json({ message: 'user Transaction fetched', userTransaction: allTransactions, success: true })
    } catch (error) {
        console.log("transaction error", error)
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getUserWithdrawController(req, res) {
    const userId = req.user.id
    try {
        const limit = 10;
        const page = req.query.page
        const skip = page * limit
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exists', success: false })
        }
        const findWithdraw = await Withdraw.find({ userId }).sort({ createdAt: -1 }).lean() || []

        return res.status(200).json({ message: 'user withdraw fetched', data: findWithdraw, success: true })
    } catch (error) {
        console.log("transaction error", error)
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getUserAllTransactionController(req, res) {
    try {
        const userId = req.user.id;

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const { status, date } = req.query;

        const findUser = await User.findById(userId);
        if (!findUser) {
            return res.status(404).json({
                message: 'User not exists',
                success: false
            });
        }

        // =========================
        // 🔥 Aggregation with Filters
        // =========================
        const transactions = await Deposit.aggregate([
            {
                $match: {
                    userId: findUser._id,
                    ...(status && { status }),
                    ...(date && {
                        createdAt: {
                            $gte: new Date(date),
                            $lte: new Date(date + "T23:59:59.999Z")
                        }
                    })
                }
            },

            {
                $project: {
                    amount: 1,
                    status: 1,
                    currency: 1,
                    createdAt: 1,
                    transactionId: 1,
                    amountToDeposit: 1,
                    customId: 1,
                    type: { $literal: "deposit" }
                }
            },

            {
                $unionWith: {
                    coll: "withdraws",
                    pipeline: [
                        {
                            $match: {
                                userId: findUser._id,
                                ...(status && { status }),
                                ...(date && {
                                    createdAt: {
                                        $gte: new Date(date),
                                        $lte: new Date(date + "T23:59:59.999Z")
                                    }
                                })
                            }
                        },
                        {
                            $project: {
                                amount: 1,
                                status: 1,
                                currency: 1,
                                createdAt: 1,
                                customId: 1,
                                method: 1,
                                type: { $literal: "withdraw" }
                            }
                        }
                    ]
                }
            },

            { $sort: { createdAt: -1 } },

            {
                $facet: {
                    list: [
                        { $skip: skip },
                        { $limit: limit }
                    ],
                    total: [
                        { $count: "count" }
                    ]
                }
            }
        ]);

        const transactionList = transactions[0]?.list || [];
        const transactionTotal = transactions[0]?.total[0]?.count || 0;

        return res.status(200).json({
            success: true,
            message: "Transactions fetched",
            data: {
                list: transactionList,
                total: transactionTotal
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false
        });
    }
}
async function addUserRequestController(req, res) {
    const { attachment, subject, issue } = req.body;
    const userId = req.user.id
    const requestPhoto = req.files["attachment"] ? req.files["attachment"][0] : null;
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'user not exist', success: false })
        }
        // if (!requestPhoto && findUser.photo == '') {
        //     return res.status(400).json({ message: "No image  uploaded", success: false });
        // }
        if (requestPhoto && findUser.photo) {
            const oldImagePath = findUser.photo;
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }
        const userRequest = await Request.create({ attachment: requestPhoto?.path || null, subject, issue, userId })
        if (userRequest) {
            return res.status(200).json({ message: "user request sent", success: true })
        }
        return res.status(200).json({ message: 'user request not sent', success: false })
    } catch (error) {
        if (requestPhoto && fs.existsSync(requestPhoto.path)) {
            fs.unlinkSync(requestPhoto.path);
        }
        return res.status(200).json({ message: error.message, success: false })
    }
}

async function getUserKycController(req, res) {
    const userId = req.params.id
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exists', success: false })
        }
        const findKyc = await Kyc.findOne({ userId }).sort({ createdAt: -1 }).lean()
        if (!findKyc) {
            return res.status(200).json({ message: 'kyc not found', success: false })
        }
        return res.status(200).json({ message: 'user kyc fetched', kycData: findKyc, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getClaimMarketController(req, res) {
    const userId = req.user.id;

    try {
        const findUser = await User.findById(userId);

        if (!findUser) {
            return res.status(404).json({
                message: 'User not exists',
                success: false
            });
        }
        const claimMarket = await ApplyMarket.find({ userId }).lean();
        const marketData = await Market.find()
            .select('photo name description hindiName hindiDescription promoCode')
            .lean();

        return res.status(200).json({
            message: 'user market fetched',
            marketData,
            claimMarket,
            success: true
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false
        });
    }
}
async function addUserKycController(req, res) {
    const { document, type } = req.body;
    const userId = req.user.id
    const kycDocument = req.files["document"] ? req.files["document"][0] : null;
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'user not exist', success: false })
        }
        const findKyc = await Kyc.findOne({ userId })
        if (findKyc) {
            if (findKyc.document && fs.existsSync(findKyc.document)) {
                fs.unlinkSync(findKyc.document)
            }
            await Kyc.findByIdAndUpdate(findKyc._id, { document: kycDocument?.path || null, type, userId, status: 'pending' }, { new: true })
            return res.status(200).json({ message: 'user kyc saved', success: true })
        }
        // if (!kycDocument && findUser.photo == '') {
        //     return res.status(400).json({ message: "No image  uploaded", success: false });
        // }
        if (kycDocument && findUser.document) {
            const oldImagePath = findUser.document;
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }
        const userKyc = await Kyc.create({ document: kycDocument?.path || null, type, userId })
        if (userKyc) {
            return res.status(200).json({ message: "user Kyc sent", success: true })
        }
        return res.status(200).json({ message: 'user Kyc not sent', success: false })
    } catch (error) {
        if (kycDocument && fs.existsSync(kycDocument.path)) {
            fs.unlinkSync(kycDocument.path);
        }
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getAllUserKycController(req, res) {
    try {
        const findKyc = await Kyc.find() || []
        return res.status(200).json({ message: 'user kyc fetched', kycData: findKyc, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}

async function joinUserTradeController(req, res) {
    try {
        const result = await withTransaction(async (session) => {
            const {
                type, openPrice, time, tradeTime,
                high, low, close, tradePair,
                amount, walletUse, ipAddress
            } = req.body;
            const userId = req.user.id

            const user = await User.findById(userId).session(session);
            if (!user) throw new Error("User does not exist");

            const websiteSetting = await WebsiteSetting.findOne().sort({ createdAt: -1 }).session(session);
            const adminData = await Admin.findOne().sort({ createdAt: -1 }).session(session);
            const pastTrade = await JoinTrade.findOne({ userId }).select('_id').session(session);

            if (!["usd", "inr"].includes(user.currency)) throw new Error("Invalid currency");

            const dollarAmount = user.currency === "usd" ? amount : amount * websiteSetting.dollerToInr;
            if (dollarAmount < websiteSetting.minTradeAmount) throw new Error("Amount is too small");

            if (walletUse === "demo" && amount > user.demoAmount) throw new Error("Insufficient demo balance");
            if (walletUse === "live" && amount > user.liveAmount) throw new Error("Insufficient live balance");

            const endTime = new Date(Date.now() + Number(time) * 1000);
            endTime.setSeconds(0, 0);
            const isLimit = await JoinTrade.find({ userId, tradePair, status: "pending" }).session(session)
            if (isLimit?.length >= 15) {
                throw new Error("You can only place 15 active bets on the same pair")
            }


            // First Trade Bonus
            let bonusAmount = 0;
            if (!pastTrade && adminData?.firstBonus && walletUse === "demo") {
                bonusAmount = (amount * adminData.firstBonus) / 100;
            }

            const [createdTrade] = await JoinTrade.create([{
                userId,
                currency: user.currency,
                type,
                tradeTime,
                high,
                low,
                close,
                openPrice,
                time,
                tradePair,
                walletUse,
                amount,
                ipAddress,
                endTime
            }], { session });
            const [marker] = await BidMarker.create([{
                pair: tradePair, amount, time: tradeTime, userId,
                duration: time, startTime: tradeTime, tradeId: createdTrade._id,
                currency: user.currency, direction: type, price: close
            }], { session })

            // Referral commission (live only)
            if (user.referedBy && websiteSetting?.commission && walletUse === 'live') {
                const refUser = await User.findById(user.referedBy).session(session);
                if (!refUser) throw new Error("Referral user not found");

                let commissionAmount = (amount * websiteSetting.commission) / 100;
                if (user.currency !== refUser.currency) {
                    commissionAmount = user.currency === "usd" ? commissionAmount * websiteSetting.dollerToInr : commissionAmount / websiteSetting.dollerToInr;
                }

                await Commission.create([{
                    userId,
                    tradeId: createdTrade._id,
                    affiliateId: refUser._id,
                    amount: commissionAmount,
                    currency: refUser.currency,
                    percentage: websiteSetting.commission
                }], { session });

                await User.updateOne({ _id: refUser._id }, { $inc: { commissionAmount } }, { session });
            }

            // Wallet update
            if (walletUse === "demo") {
                await User.updateOne({ _id: userId }, { $inc: { demoAmount: -amount + bonusAmount } }, { session });
            } else if (walletUse === "live") {
                // example after trade created
                emitTradeActivity(io, {
                    user: user?.nickName,
                    amount,
                    currency: user.currency,
                    symbol: tradePair,
                    type: type?.toUpperCase(),
                    result: null
                });
                await User.updateOne({ _id: userId }, { $inc: { liveAmount: -amount } }, { session });
            }

            return { success: true, bonus: bonusAmount, marker };
        });

        return res.json({ message: "Trade opened", ...result });
    } catch (error) {
        console.error(error);
        return res.json({ message: error.message, success: false });
    }
}
async function joinUserOrderController(req, res) {
    try {
        const result = await withTransaction(async (session) => {
            const {
                type, openPrice, orderTime, tradeTime,
                high, low, close, tradePair,
                amount, walletUse, ipAddress
            } = req.body;
            const userId = req.user.id

            // 🔹 Fetch user
            const user = await User.findById(userId).session(session);
            if (!user) throw new Error("User does not exist");

            if (walletUse === "demo" && amount > user.demoAmount) throw new Error("Insufficient demo balance");
            if (walletUse === "live" && amount > user.liveAmount) throw new Error("Insufficient live balance");

            // 🔹 Fetch website settings
            const websiteSetting = await WebsiteSetting.findOne().sort({ createdAt: -1 }).session(session);
            const endTime = new Date(Date.now() + Number(orderTime) * 1000);
            endTime.setSeconds(0, 0);
            const currency = user.currency;

            // 🔹 Create order
            const [createdOrder] = await Order.create([{
                userId,
                currency,
                type,
                tradeTime,
                high,
                low,
                close,
                openPrice,
                time: orderTime,
                tradePair,
                walletUse,
                amount,
                ipAddress,
                endTime
            }], { session });

            // 🔹 Wallet deduction
            if (walletUse === "demo") {
                await User.updateOne({ _id: userId }, { $inc: { demoAmount: -amount } }, { session });
            } else if (walletUse === "live") {
                await User.updateOne({ _id: userId }, { $inc: { liveAmount: -amount } }, { session });

                // 🔹 Referral commission (live only)
                if (user.referedBy && websiteSetting?.commission) {
                    const refUser = await User.findById(user.referedBy).session(session);
                    if (!refUser) throw new Error("Referral user not found");

                    let commissionAmount = (amount * websiteSetting.commission) / 100;

                    // Currency conversion
                    if (user.currency !== refUser.currency) {
                        commissionAmount = user.currency === "usd"
                            ? commissionAmount * websiteSetting.dollerToInr
                            : commissionAmount / websiteSetting.dollerToInr;
                    }

                    await Commission.create([{
                        userId,
                        tradeId: createdOrder._id,
                        affiliateId: refUser._id,
                        amount: commissionAmount,
                        currency: refUser.currency,
                        percentage: websiteSetting.commission
                    }], { session });

                    await User.updateOne({ _id: refUser._id }, { $inc: { commissionAmount } }, { session });
                }
            }

            return { success: true };
        });

        return res.json({ message: "User order created", ...result });

    } catch (error) {
        console.error(error);
        return res.json({ message: error.message, success: false });
    }
}
async function joinDemoTradeController(req, res) {
    const { type, openPrice, time, tradePair, amount, walletUse, tradeTime } = req.body;
    const userId = req.user.id
    try {
        const endTime = new Date(Date.now() + Number(time) * 1000);
        endTime.setSeconds(0, 0);
        const userTrade = await JoinTradeDemo.create({ userId, type, tradeTime, openPrice, time, tradePair, walletUse, amount, endTime })
        if (userTrade) {
            return res.status(200).json({ message: "Demo Trade sent", success: true })
        }
        return res.status(200).json({ message: 'Demo Trade not sent', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getDemoTradeController(req, res) {
    const userId = req.params.id
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const { status, date } = req.query;
        const query = {};
        if (userId) query.userId = userId;
        if (status && status !== 'All') query.status = status;
        if (date) {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(date);
            end.setHours(23, 59, 59, 999);
            query.createdAt = {
                $gte: start,
                $lte: end
            };
        }
        const findUserTrade = await JoinTradeDemo.find(query).sort({ createdAt: -1 }).limit(limit).skip(skip);
        const totalUsers = await JoinTradeDemo.countDocuments(query);
        const totalPages = Math.ceil(totalUsers / limit);

        return res.status(200).json({
            message: 'User trade data fetched',
            userTrade: findUserTrade,
            totalPages,
            success: true
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false
        });
    }
}
async function getUserTradeController(req, res) {
    const userId = req.user.id
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const { status, date } = req.query;
        const query = {};
        if (userId) query.userId = userId;
        if (status && status !== 'All') query.status = status;
        if (date) {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(date);
            end.setHours(23, 59, 59, 999);
            query.createdAt = {
                $gte: start,
                $lte: end
            };
        }
        const findUserTrade = await JoinTrade.find(query).sort({ createdAt: -1 }).limit(limit).skip(skip);
        const totalUsers = await JoinTrade.countDocuments(query);
        const totalPages = Math.ceil(totalUsers / limit);

        return res.status(200).json({
            message: 'User trade data fetched',
            userTrade: findUserTrade,
            totalPages,
            success: true
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false
        });
    }
}
async function cancelOrderController(req, res) {
    const { orderId } = req.body
    const userId = req.user.id
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exist', success: false })
        }
        const findOrder = await Order.findById(orderId)
        if (!findOrder) {
            return res.status(200).json({ message: 'Order not exist', success: false })
        }
        const update = await Order.findByIdAndUpdate(orderId, { status: 'closed' }, { new: true })
        const alreadyExist = await CloseTrade.findOne({ time: findOrder.closingData.time })
        if (!alreadyExist) {

            await CloseTrade.create(findOrder.closingData)
        }
        return res.status(200).json({ message: "Order closed", success: true })

    } catch (error) {
        return res.status(500).json({ message: error, success: false })
    }
}
async function getTradeDataController(req, res) {
    const tradeId = req.params.id
    try {
        const findTrade = await JoinTrade.findById(tradeId)
        if (!findTrade) {
            return res.status(200).json({ message: 'Trade not exist', success: false })
        }
        const response = await axios.get(`https://api.polygon.io/v2/aggs/ticker/${findTrade.tradePair}/range/1/minute/${findTrade.tradeTime}/${findTrade?.closingData?.time}?apiKey=${process.env.POLYGON_API_KEY}`);

        const chartData = response.data.results.map(p => ({
            time: Math.floor(p.t / 1000),
            value: parseFloat(p.c.toFixed(2))
        }));
        return res.status(200).json({ message: "Trade fetched", tradeData: findTrade, chartData, success: true })

    } catch (error) {
        return res.status(500).json({ message: error, success: false })
    }
}
async function getUserOrderController(req, res) {
    const userId = req.user.id
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const { status, date } = req.query;
        const query = {};
        if (userId) query.userId = userId;
        if (status && status !== 'All') query.status = status;
        if (date) {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(date);
            end.setHours(23, 59, 59, 999);
            query.createdAt = {
                $gte: start,
                $lte: end
            };
        }
        const findUserTrade = await Order.find(query).sort({ createdAt: -1 }).limit(limit).skip(skip);
        const totalUsers = await Order.countDocuments(query);
        const totalPages = Math.ceil(totalUsers / limit);

        return res.status(200).json({
            message: 'User order data fetched',
            userOrder: findUserTrade,
            totalPages,
            success: true
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false
        });
    }
}
async function readNotificationController(req, res) {
    const { notificationIds, } = req.body
    const userId = req.user.id
    try {
        const isUser = await User.findById(userId)
        if (!isUser) {
            return res.status(200).json({ message: 'user not found', success: false })
        }
        for (const notify of notificationIds) {
            const isExist = await ReadNotification.findOne({ notify })
            if (isExist) {
                continue;
            } else {
                await ReadNotification.create({ notificationId: notify, userId })
            }
        }
        return res.status(200).json({ message: "Notification read successfully", success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function setDemoBalance(req, res) {
    const userId = req.user.id
    try {
        const user = await User.findById(userId);
        if (!user) {
            return res.status(200).json({ message: 'User not found', success: false });
        }
        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
        const exchangeRate = Number(websiteData?.dollerToInr) || Number(process.env.USD_TO_INR) || 80;

        if (user.currency == 'usd') {
            user.demoAmount = 10000;
        } else {
            user.demoAmount = 10000 * exchangeRate
        }
        await user.save();
        return res.status(200).json({ message: 'Demo balance set to 10,000', success: true });

    } catch (error) {

    }
}
async function getCommissionListController(req, res) {
    try {
        let { page = 1, limit = 10, affiliateId } = req.query;

        page = Number(page);
        limit = Number(limit);

        const skip = (page - 1) * limit;

        // 🔎 Filter (optional)
        const filter = {};
        if (affiliateId) {
            filter.affiliateId = affiliateId;
        }

        // 📊 Total Count
        const totalRecords = await Commission.countDocuments(filter);

        // 📃 Paginated Data
        const commissions = await Commission.find(filter)
            .populate("userId", "nickName email photo").populate("tradeId")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalRecords / limit),
            totalRecords,
            data: commissions
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}
async function getMyRefferalsController(req, res) {
    try {
        const { referedBy } = req.params
        let { page = 1, limit = 10, } = req.query;

        page = Number(page);
        limit = Number(limit);

        const skip = (page - 1) * limit;

        // 🔎 Filter (optional)
        const filter = {};
        if (referedBy) {
            filter.referedBy = referedBy;
        }

        // 📊 Total Count
        const totalRecords = await User.countDocuments(filter);

        // 📃 Paginated Data
        const users = await User.find(filter).select('nickName photo email createdAt')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        return res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalRecords / limit),
            totalRecords,
            data: users
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}
async function affiliateDashboardData(req, res) {
    const { id } = req.params;

    try {
        // 1️⃣ Get user
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const referredUsers = await User.find({ referedBy: id }).select('_id');
        const totalUsers = referredUsers.length;
        const referredUserIds = referredUsers.map(u => u._id);
        const commissions = await Commission.find({ affiliateId: id });
        const totalTrades = commissions.length;
        const websiteSettings = await WebsiteSetting.findOne({});
        const siteCurrency = user.currency || 'usd';
        const conversionRates = websiteSettings.dollerToInr || {};
        let totalCommission = 0;
        commissions.forEach(c => {
            const rate = conversionRates[c.currency] || 1;
            const siteRate = conversionRates[siteCurrency] || 1;
            const amountInSiteCurrency = (c.amount / rate) * siteRate;
            totalCommission += amountInSiteCurrency;
        });
        totalCommission = Number(totalCommission.toFixed(2));

        const activeUserIds = await JoinTrade.distinct('userId', {
            userId: { $in: referredUserIds },
            walletUse: 'live'
        });

        const activeUserIdStrings = activeUserIds.map(id => id.toString());
        const inactiveUsersCount = referredUserIds.filter(uId =>
            !activeUserIdStrings.includes(uId.toString())
        ).length;
        return res.status(200).json({
            success: true,
            data: {
                totalUsers,
                totalTrades,
                totalCommission,
                currency: siteCurrency, activeUser: activeUserIds?.length, inactiveUser: inactiveUsersCount
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}
async function top10Affiliates(req, res) {
    try {
        const topAffiliates = await User.aggregate([
            {
                $match: {
                    referedBy: { $exists: false }  // Optional: Agar affiliate wahi user hai jise kisi ne refer nahi kiya
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "referedBy",
                    as: "referredUsers"
                }
            },
            {
                $addFields: {
                    referralCount: { $size: "$referredUsers" }
                }
            },
            {
                $sort: { referralCount: -1 }
            },
            {
                $limit: 10
            },
            {
                $project: {
                    nickName: 1,
                    email: 1,
                    photo: 1,
                    referralCount: 1
                }
            }
        ]);

        return res.status(200).json({ success: true, data: topAffiliates });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: error.message });
    }
}
async function getBidMarkders(req, res) {
    const { pair } = req.params
    const userId = req.user.id
    try {
        const user = await User.findById(userId)
        if (!user) {
            return res.status(200).json({ message: "User not exists", success: false })
        }
        const markers = await BidMarker.find({ userId, pair })
        return res.status(200).json({ message: "Marker data fetched", success: true, markers })
    } catch (error) {

    }
}
function getWeekNumber(date) {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
}
async function withTransaction(txnFunc) {
    const session = await mongoose.startSession();
    try {
        let result;
        await session.withTransaction(async () => {
            result = await txnFunc(session);
        });
        return result;
    } finally {
        session.endSession();
    }
}
export const saveFcmToken = async (req, res) => {
    try {
        const userId = req.user.id;
        const { fcmToken } = req.body;

        await User.findByIdAndUpdate(userId, { fcmToken });

        res.json({ success: true });
    } catch (err) {
        console.log("errr", err)
        res.status(500).json({ success: false });
    }
};
export {
    getUserDataController, updateUserController, updateUserSettingController, depositAmountController, getCommissionListController,
    addUserRequestController, getUserRequestController, getUserTransactionController, withdrawAmountController, getMyRefferalsController, getUserWithdrawController,
    getUserKycController, addUserKycController, getAllUserKycController, joinUserTradeController, getUserTradeController, top10Affiliates,
    getClaimMarketController, readNotificationController, joinDemoTradeController, getDemoTradeController, depositInitiateController,
    joinUserOrderController, getUserOrderController, cancelOrderController, getTradeDataController, setDemoBalance, affiliateDashboardData,
    affiliateWithdrawAmountController, getBidMarkders, getUserAllTransactionController, getUserController, depositByScreenshotController
}