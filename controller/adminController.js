import Admin from "../models/Admin.js";
import AuditLog from "../models/AuditLogs.js";
import Deposit from "../models/Deposit.js";
import FrontendSupport from "../models/frontend/FrontendSupport.js";
import JoinTournament from "../models/JoinTournament.js";
import JoinTrade from "../models/JoinTrade.js";
import Kyc from "../models/Kyc.js";
import Request from "../models/Request.js";
import User from "../models/User.js";
import Withdraw from "../models/Withdraw.js";
import jwt from 'jsonwebtoken'
import fs from 'fs'
import PromoCode from "../models/PromoCode.js";
import LoginUser from "../models/LoginUser.js";
import Notification from "../models/Notification.js";
import WebsiteSetting from "../models/WebsiteSetting.js";
import Order from "../models/Order.js";
import Staff from "../models/Staff.js";
import bcrypt from "bcryptjs";
import Chat from "../models/Chat.js";
import PaymentInfo from "../models/PaymentInfo.js";
import { sendNotification } from "../helper/sendPush.js";
import UserSetting from "../models/UserSetting.js";
async function adminLoginController(req, res) {
    const { email, password } = req.body;
    try {
        const admin = await Admin.findOne({ email });

        if (admin) {
            const isMatch = await bcrypt.compare(password, admin.password);
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid credentials', success: false });
            }
            const token = jwt.sign({ user: email, role: "owner" }, process.env.JWT_SECRET, { expiresIn: '1d' });
            return res.status(200).json({ message: 'Login success', token, success: true, isOwner: true });
        }
        const isStaff = await Staff.findOne({ email })
        if (isStaff) {
            const isMatch = await bcrypt.compare(password, isStaff.password)
            if (!isMatch) {
                return res.status(200).json({ message: "Invalid password", success: false })
            }

            const booleanFields = [
                "createUser",
                "editUser",
                "deleteUser",
                "kycStatus",
                "withdrawStatus",
                "frontendData",
                "addPlan",
                "deletePlan",
                "editPlan",
                "addPromo",
                "deletePromo",
                "editPromo",
                "withdrawTerm",
                "addNotification",
                "deleteNotification",
                "editNotification",
            ];
            // Extract only fields that are TRUE
            const permissions = booleanFields.filter(field => isStaff[field] === true);
            const token = jwt.sign({
                user: email, role: "staff",
                permissions
            }, process.env.JWT_SECRET, { expiresIn: '1d' });
            return res.status(200).json({ message: 'Login success', token, success: true, isOwner: false, permissions });
        }
        return res.status(200).json({ message: 'Admin not found or incorrect credentials', success: false });

    } catch (error) {
        console.log(error);
        return res.status(200).json({ message: error.message, success: false });
    }
}
async function adminProfileController(req, res) {
    const { name, email, password, authEmail, authPassword, emailService, port, } = req.body;
    const photoPath = req.files["adminPhoto"] ? req.files["adminPhoto"][0] : null;
    try {
        const insertData = { name, email, authEmail, authPassword, emailService, port, };
        const hashPassword = await bcrypt.hash(password, 10)
        if (hashPassword) {
            insertData.password = hashPassword
        }
        const findAdmin = await Admin.findOne();
        if (findAdmin) {
            if (photoPath && findAdmin.adminPhoto) {
                const oldPath = findAdmin.adminPhoto;
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            insertData.photo = photoPath ? photoPath.path : findAdmin.photo;
            const updatedAdmin = await Admin.findByIdAndUpdate(findAdmin._id, insertData, { new: true });
            return res.status(200).json({
                message: 'Admin data updated',
                adminData: updatedAdmin,
                success: true,
            });
        } else {
            if (photoPath) {
                insertData.photo = photoPath.path;
            }

            const newAdmin = await Admin.create(insertData);

            return res.status(200).json({
                message: 'Admin profile created',
                adminData: newAdmin,
                success: true,
            });
        }
    } catch (error) {
        console.error(error);
        return res.status(200).json({ message: error.message, success: false });
    }
}
async function getAdminProfileController(req, res) {
    try {
        const [findAdmin, findPayment] = await Promise.all([
            Admin.findOne(),
            PaymentInfo.findOne().sort({ createdAt: -1 })
        ]);

        return res.status(200).json({ message: "admin data fetched", adminData: findAdmin, paymentData: findPayment, success: true });


    } catch (error) {
        return res.status(200).json({ message: error.message, success: false });
    }
}
async function withdrawStatusController(req, res) {
    const { withdrawId, status, comment } = req.body;
    try {
        const findWithdraw = await Withdraw.findById(withdrawId)
        if (!findWithdraw) {
            return res.status(200).json({ message: 'Withdraw not exist', success: false })
        }
        const withdrawAction = await Withdraw.findByIdAndUpdate(withdrawId, { status, comment }, { new: true })
        const findUser = await User.findById(findWithdraw.userId)
        if (withdrawAction) {
            if (status == 'reject') {
                findUser.liveAmount = (findUser.liveAmount || 0) + findWithdraw.amount;
                await findUser.save();
            }
            await AuditLog.create({ title: `Withdraw request ${status} `, description: `${findUser.nickName} withdraw request of ${findWithdraw.amount} is ${status}`, action: status })
            return res.status(200).json({ message: " Withdraw updated", success: true })
        }
        else {
            return res.status(200).json({ message: 'withdraw not updated', success: false })
        }
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function walletActionController(req, res) {
    const { userId, amount } = req.body;
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exist', success: false })
        }
        const userAction = await User.findByIdAndUpdate(userId, { liveAmount: amount }, { new: true })
        if (userAction) {
            await AuditLog.create({ title: "User wallet update", description: `${findUser.nickName} wallet Updated to ${amount}`, action: 'Update' })
            return res.status(200).json({ message: " wallet updated", success: true })
        }
        else {
            return res.status(200).json({ message: 'wallet not updated', success: false })
        }
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function kycActionController(req, res) {
    const { kycId, status } = req.body;
    try {
        const findkyc = await Kyc.findById(kycId)
        if (!findkyc) {
            return res.status(200).json({ message: 'kyc not exist', success: false })
        }
        const findUser = await User.findById(findkyc.userId)
        const userAction = await Kyc.findByIdAndUpdate(kycId, { status }, { new: true })
        if (userAction) {
            if (!findUser.isKycVerify && status == 'verify') {
                findUser.isKycVerify = true
                await findUser.save()
            }
            if (!findUser.isKycVerify && status !== 'verify') {
                findUser.isKycVerify = false
                await findUser.save()
            }
            await AuditLog.create({ title: "User kyc update", description: `${findUser.nickName} kyc Updated to ${status}`, action: 'Update' })
            return res.status(200).json({ message: " kyc updated", success: true })
        }
        else {
            return res.status(200).json({ message: 'kyc not updated', success: false })
        }
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function userActionController(req, res) {
    const { userId, status } = req.body;
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'user not exist', success: false })
        }
        const userAction = await User.findByIdAndUpdate(userId, { status }, { new: true })
        if (userAction) {
            await AuditLog.create({ title: "User status update", description: `${findUser.nickName} status Updated to ${status}`, action: 'Update' })
            return res.status(200).json({ message: " user updated", success: true })
        }
        else {
            return res.status(200).json({ message: 'user not updated', success: false })
        }
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getAllUserController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const search = req.query.search || '';

        const skip = (page - 1) * limit;

        // Build a dynamic filter for search
        const searchFilter = search
            ? {
                $or: [
                    { nickName: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } },
                    { lastName: { $regex: search, $options: 'i' } }
                ]
            }
            : {};

        // Find users with optional search
        const findUser = await User.find(searchFilter)
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const totalUsers = await User.countDocuments(searchFilter);
        const totalPages = Math.ceil(totalUsers / limit);

        return res.status(200).json({
            message: 'User data fetched',
            userData: findUser,
            totalPages,
            success: true
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message || 'Internal Server Error',
            success: false
        });
    }
}
async function getUserLogController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const findLog = await LoginUser.find().sort({ createdAt: -1 }).populate({ path: 'userId', select: "nickName" }).limit(limit).skip(skip) || []
        const totalLogs = await LoginUser.countDocuments()
        const totalPages = Math.ceil(totalLogs / limit)
        return res.status(200).json({ message: 'Log data fetched', logData: findLog, totalPages, success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getAllKycController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const search = req.query.search || '';
        const status = req.query.status || '';
        const query = {};
        // Status filter
        if (status) {
            query.status = status;
        }
        const findKyc = await Kyc.find(query)
            .sort({ createdAt: -1 })
            .populate({
                path: 'userId',
                select: 'nickName email aadhar',
                match: search
                    ? {
                        $or: [
                            { email: { $regex: search, $options: 'i' } },
                            { nickName: { $regex: search, $options: 'i' } },
                        ],
                    }
                    : {},
            })
            .limit(limit)
            .skip(skip);
        // Filter out null userIds from populate if search didn't match
        const filteredKyc = findKyc.filter((k) => k.userId !== null);
        const totalKycs = await Kyc.countDocuments(query);
        const totalPages = Math.ceil(totalKycs / limit);

        return res.status(200).json({
            message: 'KYC data fetched',
            kycData: filteredKyc,
            totalPages,
            success: true,
        });

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false });
    }
}

async function getAllTradeController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const { tradePair, status, date } = req.query;

        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 });
        const exchangeRate = Number(websiteData?.dollerToInr || process.env.usd_TO_INR || 87);

        let filter = {};
        if (tradePair) {
            filter.tradePair = { $regex: tradePair, $options: 'i' };
        }
        if (status) {
            filter.status = status;
        }
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            filter.createdAt = { $gte: startDate, $lte: endDate };
        }

        const findTrade = await JoinTrade.find(filter)
            .sort({ createdAt: -1 })
            .populate('userId')
            .limit(limit)
            .skip(skip) || [];

        const totalTrades = await JoinTrade.countDocuments();
        const winTrade = await JoinTrade.countDocuments({ status: "win" });
        const lossTrade = await JoinTrade.countDocuments({ status: "loss" });
        const pendingTrade = await JoinTrade.countDocuments({ status: "pending" });
        const livePending = await JoinTrade.countDocuments({ status: "pending" });

        // 🔁 USD Conversion for Amount & Profit Totals (Optional)
        const aggregateResult = await JoinTrade.aggregate([
            { $match: filter },
            {
                $addFields: {
                    convertedAmount: {
                        $cond: [
                            { $eq: ["$currency", "INR"] },
                            { $divide: ["$amount", exchangeRate] },
                            "$amount"
                        ]
                    },
                    convertedProfit: {
                        $cond: [
                            { $eq: ["$currency", "INR"] },
                            { $divide: ["$profit", exchangeRate] },
                            "$profit"
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    totalAmountUSD: { $sum: "$convertedAmount" },
                    totalProfitUSD: { $sum: "$convertedProfit" },
                    avgProfitUSD: { $avg: "$convertedProfit" },
                }
            }
        ]);

        const totals = aggregateResult[0] || {
            totalAmountUSD: 0,
            totalProfitUSD: 0,
            avgProfitUSD: 0
        };

        const totalPages = Math.ceil(await JoinTrade.countDocuments(filter) / limit);

        return res.status(200).json({
            message: 'Trade data fetched',
            success: true,
            winTrade,
            lossTrade,
            pendingTrade,
            livePending,
            totalTrades,
            totalPages,
            allTrade: findTrade,
            totals: {
                totalAmountUSD: totals.totalAmountUSD.toFixed(2),
                totalProfitUSD: totals.totalProfitUSD.toFixed(2),
                avgProfitUSD: totals.avgProfitUSD.toFixed(2)
            }
        });

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false });
    }
}
async function getAllOrderController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const { tradePair, status, date } = req.query;
        let filter = {};
        if (tradePair) {
            filter.tradePair = { $regex: tradePair, $options: 'i' };
        }
        if (status) {
            filter.status = status;
        }
        if (date) {
            const startDate = new Date(date);
            startDate.setHours(0, 0, 0, 0);
            const endDate = new Date(date);
            endDate.setHours(23, 59, 59, 999);
            filter.createdAt = { $gte: startDate, $lte: endDate };
        }
        const findOrder = await Order.find(filter).sort({ createdAt: -1 }).populate('userId').limit(limit).skip(skip) || []
        const totalOrders = await Order.countDocuments()
        const activeOrder = await Order.countDocuments({ status: "active" })
        const closedOrder = await Order.countDocuments({ status: "closed" })

        const totalPages = Math.ceil(await Order.countDocuments(filter) / limit)
        return res.status(200).json({ message: 'Prder data fetched', activeOrder, closedOrder, allOrder: findOrder, totalOrders, totalPages, success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getAllLiveTradeController(req, res) {
    try {
        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
        const exchangeRate = websiteData.dollerToInr || process.env.USD_TO_INR || 87
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const { tradePair, status, date } = req.query;
        let filter = {};
        if (tradePair) {
            filter.tradePair = { $regex: tradePair, $options: 'i' };
        }
        if (status) {
            filter.status = 'pending';
        }
        const findTrade = await JoinTrade.find(filter).sort({ createdAt: -1 }).populate('userId').limit(limit).skip(skip) || []
        const totalTrades = await JoinTrade.countDocuments()
        const upTrade = await JoinTrade.countDocuments({ status: "pending", type: "UP" })
        const downTrade = await JoinTrade.countDocuments({ status: "pending", type: "DOWN" })
        const upResult = await JoinTrade.aggregate([
            { $match: { status: "pending", type: "UP", currency: "usd" } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);
        const downResult = await JoinTrade.aggregate([
            { $match: { status: "pending", type: "DOWN", currency: "usd" } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);
        const upResultInr = await JoinTrade.aggregate([
            { $match: { status: "pending", type: "UP", currency: "inr" } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);
        const downResultInr = await JoinTrade.aggregate([
            { $match: { status: "pending", type: "DOWN", currency: "inr" } },
            { $group: { _id: null, total: { $sum: "$amount" } } }
        ]);
        const upAmountUsd = upResult.length > 0 ? upResult[0].total : 0;
        const upAmountInr = upResultInr.length > 0 ? upResultInr[0].total : 0;
        const upAmount = (upAmountInr / exchangeRate) + upAmountUsd
        const downAmountUsd = downResult.length > 0 ? downResult[0].total : 0;
        const downAmountInr = downResultInr.length > 0 ? downResultInr[0].total : 0;
        const downAmount = (downAmountInr / exchangeRate) + downAmountUsd
        const totalAmount = upAmount + downAmount;
        const pendingTrade = await JoinTrade.countDocuments({ status: "pending" })
        const livePending = await JoinTrade.countDocuments({ status: "pending" })
        const totalPages = Math.ceil(await JoinTrade.countDocuments(filter) / limit)
        return res.status(200).json({ message: 'Trade data fetched', upTrade, downTrade, totalAmount, livePending, upAmount, downAmount, pendingTrade, allTrade: findTrade, totalTrades, totalPages, success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getWithdrawController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const { withdrawId, status, date, type } = req.query;
        let query = {};
        if (withdrawId) {
            query.customId = withdrawId;
        }
        if (status) {
            query.status = status;
        }
        if (type) {
            query.type = type;
        }
        if (date) {
            const start = new Date(date);
            const end = new Date(date);
            end.setDate(end.getDate() + 1);
            query.createdAt = { $gte: start, $lt: end };
        }
        const findWithdraw = await Withdraw.find(query)
            .sort({ createdAt: -1 })
            .populate({
                path: 'userId',
                populate: {
                    path: 'levelId'
                }
            })
            .limit(limit)
            .skip(skip);

        const totalWithdraws = await Withdraw.countDocuments(query);
        const totalPages = Math.ceil(totalWithdraws / limit);

        if (status === 'pending') {
            const priorityMap = {
                'top priority': 3,
                'high priority': 2,
                'normal priority': 1
            };
            findWithdraw.sort((a, b) => {
                const aPriority = priorityMap[a.userId?.levelId?.fundsWithdraw] || 0;
                const bPriority = priorityMap[b.userId?.levelId?.fundsWithdraw] || 0;
                return bPriority - aPriority;
            });
        }

        return res.status(200).json({
            message: 'Withdraw data fetched',
            allWithdraw: findWithdraw,
            totalWithdraws,
            totalPages,
            success: true,
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false,
        });
    }
}


async function getTransactionController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const MAX_LIMIT = 100000;

        const { transactionId, date, type } = req.query;

        let depositsQuery = {};
        let withdrawsQuery = {};

        // Filter by user nickname
        if (transactionId) {

            depositsQuery.transactionId = transactionId;
            withdrawsQuery.transactionId = transactionId;
        }

        // Filter by date (exact match, can be adjusted for range)
        if (date) {
            const start = new Date(date);
            const end = new Date(date);
            end.setDate(end.getDate() + 1);

            depositsQuery.createdAt = { $gte: start, $lt: end };
            withdrawsQuery.createdAt = { $gte: start, $lt: end };
        }

        // Filter by type
        let userDeposit = [];
        let userWithdraw = [];

        if (!type || type === 'deposit') {
            userDeposit = await Deposit.find(depositsQuery)
                .populate('userId', 'nickName email contactNumber').populate('paymentInfoId')
                .sort({ createdAt: -1 });
        }

        if (!type || type === 'withdraw') {
            userWithdraw = await Withdraw.find(withdrawsQuery)
                .populate('userId')
                .sort({ createdAt: -1 });
        }

        const depositsWithType = userDeposit.map((item) => ({
            ...item.toObject(),
            type: 'deposit',
        }));

        const withdrawsWithType = userWithdraw.map((item) => ({
            ...item.toObject(),
            type: 'withdraw',
        }));

        const transactions = [...depositsWithType, ...withdrawsWithType];
        transactions.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        let paginatedTransactions = transactions;

        if (limit < MAX_LIMIT) {
            paginatedTransactions = transactions.slice(skip, skip + limit);
        }

        return res.status(200).json({
            message: 'User transactions fetched',
            userTransaction: paginatedTransactions,
            currentPage: page,
            totalTransactions: transactions.length,
            totalPages: Math.ceil(transactions.length / limit),
            success: true,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false });
    }
}


async function adminDashboardController(req, res) {
    try {
        const today = new Date();
        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
        const exchangeRate = websiteData.dollerToInr || process.env.USD_TO_INR || 83; // Static rate — change or make dynamic as needed

        // ===== Daily Signups (Last 6 Days) =====
        const dayWiseSignUp = [];
        for (let i = 5; i >= 0; i--) {
            const pastDate = new Date(today);
            pastDate.setDate(today.getDate() - i);
            const startOfDay = new Date(pastDate.setHours(0, 0, 0, 0));
            const endOfDay = new Date(pastDate.setHours(23, 59, 59, 999));
            const daySignups = await User.countDocuments({
                createdAt: { $gte: startOfDay, $lte: endOfDay }
            });
            dayWiseSignUp.push(daySignups);
        }

        // ===== Weekly Signups (Last 6 Weeks) =====
        const weekWiseSignUp = [];
        for (let i = 5; i >= 0; i--) {
            const pastWeekStart = new Date(today);
            pastWeekStart.setDate(today.getDate() - (i * 7));
            pastWeekStart.setHours(0, 0, 0, 0);
            const pastWeekEnd = new Date(today);
            pastWeekEnd.setDate(today.getDate() - ((i - 1) * 7));
            pastWeekEnd.setHours(23, 59, 59, 999);

            const weekSignups = await User.countDocuments({
                createdAt: { $gte: pastWeekStart, $lte: pastWeekEnd }
            });
            weekWiseSignUp.push(weekSignups);
        }

        const totalUsers = await User.countDocuments();
        const totalTrades = await JoinTrade.countDocuments();
        const totalJoinTournament = await JoinTournament.countDocuments();

        const depositData = await Deposit.find().select('amount currency').lean();
        let totalDeposit = 0;
        for (const dep of depositData) {
            const amount = dep.currency === 'inr' ? dep.amount / exchangeRate : dep.amount;
            totalDeposit += amount;
        }

        const withdrawData = await Withdraw.find().select('amount currency').lean();
        let totalWithdraw = 0;
        for (const wd of withdrawData) {
            const amount = wd.currency === 'inr' ? wd.amount / exchangeRate : wd.amount;
            totalWithdraw += amount;
        }

        // ===== Day-wise Trade Count (Last 7 Days) =====
        const dayWiseTradeCount = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const startOfDay = new Date(date.setHours(0, 0, 0, 0));
            const endOfDay = new Date(date.setHours(23, 59, 59, 999));

            const tradesCount = await JoinTrade.countDocuments({
                createdAt: { $gte: startOfDay, $lte: endOfDay }
            });

            const dayLabel = startOfDay.toLocaleDateString('en-US', { weekday: 'short' });

            dayWiseTradeCount.push({
                date: startOfDay.toISOString().split("T")[0],
                day: dayLabel,
                trades: tradesCount
            });
        }

        // ===== Monthly Deposits & Withdrawals (with conversion) =====
        const sixMonthsAgo = new Date(today);
        sixMonthsAgo.setMonth(today.getMonth() - 5);
        sixMonthsAgo.setDate(1);
        sixMonthsAgo.setHours(0, 0, 0, 0);

        const rawMonthlyDeposits = await Deposit.find({ createdAt: { $gte: sixMonthsAgo } });
        const rawMonthlyWithdrawals = await Withdraw.find({ createdAt: { $gte: sixMonthsAgo } });

        const monthlyDepositMap = {};
        const monthlyWithdrawMap = {};

        for (const dep of rawMonthlyDeposits) {
            const date = new Date(dep.createdAt);
            const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
            const amount = dep.currency === 'inr' ? dep.amount / exchangeRate : dep.amount;
            monthlyDepositMap[key] = (monthlyDepositMap[key] || 0) + amount;
        }

        for (const wd of rawMonthlyWithdrawals) {
            const date = new Date(wd.createdAt);
            const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
            const amount = wd.currency === 'inr' ? wd.amount / exchangeRate : wd.amount;
            monthlyWithdrawMap[key] = (monthlyWithdrawMap[key] || 0) + amount;
        }

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
            'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        const monthlyData = [];
        for (let i = 5; i >= 0; i--) {
            const date = new Date(today);
            date.setMonth(today.getMonth() - i);
            date.setDate(1);
            const year = date.getFullYear();
            const month = date.getMonth() + 1;
            const label = `${monthNames[month - 1]} ${year}`;
            const key = `${year}-${month}`;

            monthlyData.push({
                month: label,
                deposit: Math.round(monthlyDepositMap[key] || 0),
                withdraw: Math.round(monthlyWithdrawMap[key] || 0)
            });
        }

        // ===== Active Users (login + joined trade + deposit in last 30 days) =====
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const loginUsers = (
            await LoginUser.find({ createdAt: { $gte: thirtyDaysAgo } }).distinct("userId")
        ).map(id => id.toString());

        const joinTrades = (
            await JoinTrade.find({ createdAt: { $gte: thirtyDaysAgo } }).distinct("userId")
        ).map(id => id.toString());

        const deposits = (
            await Deposit.find({ createdAt: { $gte: thirtyDaysAgo } }).distinct("userId")
        ).map(id => id.toString());

        const joinTradeSet = new Set(joinTrades);
        const depositSet = new Set(deposits);
        const commonUsers = loginUsers.filter(userId =>
            joinTradeSet.has(userId) && depositSet.has(userId)
        );
        const activeUsers = commonUsers.length;

        // ===== Trade Stats =====
        const totalJoin = await JoinTrade.countDocuments();
        const totalWin = await JoinTrade.countDocuments({ status: 'win' });
        const totalLoss = await JoinTrade.countDocuments({ status: 'loss' });

        const winPercentage = totalJoin ? ((totalWin / totalJoin) * 100).toFixed(2) : 0;
        const lossPercentage = totalJoin ? ((totalLoss / totalJoin) * 100).toFixed(2) : 0;

        return res.status(200).json({
            message: "Admin data fetched",
            activeUsers,
            transactionData: monthlyData,
            winPercentage,
            lossPercentage,
            totalDeposit: Math.round(totalDeposit),
            totalWithdraw: Math.round(totalWithdraw),
            dayWiseTradeCount,
            dayWiseSignUp,
            weekWiseSignUp,
            totalUsers,
            totalTrades,
            totalJoinTournament,
            success: true
        });

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false });
    }
}

async function getContactQueryController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const findRequest = await FrontendSupport.find().sort({ createdAt: -1 }).limit(limit).skip(skip) || []
        const totalRequests = await FrontendSupport.countDocuments()
        const totalPages = Math.ceil(totalRequests / limit)
        return res.status(200).json({ message: 'Request data fetched', requestData: findRequest, totalPages, success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getAuditLogController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const findRequest = await AuditLog.find().sort({ createdAt: -1 }).limit(limit).skip(skip) || []
        const totalRequests = await AuditLog.countDocuments()
        const totalPages = Math.ceil(totalRequests / limit)
        return res.status(200).json({ message: 'Request data fetched', auditData: findRequest, totalPages, success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getAllUserRequestController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const findRequest = await Request.find().populate('userId').sort({ createdAt: -1 }).limit(limit).skip(skip) || []
        const totalRequests = await Request.countDocuments()
        const totalPages = Math.ceil(totalRequests / limit)
        return res.status(200).json({ message: 'Request data fetched', requestData: findRequest, totalPages, success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getPanelSetting(req, res) {
    try {
        const adminData = await Admin.findOne().sort({ createdAt: -1 }).select('firstBonus')
        return res.status(200).json({ message: "data fetch", firstBonus: adminData.firstBonus, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function incomeReportController(req, res) {
    try {
        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 });
        const exchangeRate = websiteData?.dollerToInr || process.env.USD_TO_INR || 83;

        const now = new Date();
        const getDateRange = (daysAgo) => {
            const start = new Date();
            start.setDate(now.getDate() - daysAgo);
            start.setHours(0, 0, 0, 0);
            const end = new Date();
            end.setHours(23, 59, 59, 999);
            return { start, end };
        };

        const ranges = {
            daily: getDateRange(1),
            weekly: getDateRange(7),
            monthly: getDateRange(30)
        };

        const report = {};

        for (const [key, { start, end }] of Object.entries(ranges)) {
            const trades = await JoinTrade.find({
                walletUse: 'live',
                createdAt: { $gte: start, $lte: end },
                status: { $in: ['win', 'loss'] }
            });
            const orders = await Order.find({
                walletUse: 'live',
                createdAt: { $gte: start, $lte: end },
            })

            let adminIncome = 0;
            let totalTrades = trades.length;
            let winCount = 0;
            let lossCount = 0;

            trades.forEach(trade => {
                const rate = trade.currency === 'inr' ? exchangeRate : 1;
                const amountUSD = (trade.amount || 0) / rate;
                const profitUSD = (trade.profit || 0) / rate;

                if (trade.status === 'win') {
                    adminIncome -= profitUSD;
                    winCount++;
                } else if (trade.status === 'loss') {
                    adminIncome += amountUSD;
                    lossCount++;
                }
            });
            orders.forEach(trade => {
                const rate = trade.currency === 'inr' ? exchangeRate : 1;
                const amountUSD = (trade.amount || 0) / rate;
                const profitUSD = (trade.profit || 0) / rate;

                if (trade.profit > 0) {
                    adminIncome -= profitUSD;
                    winCount++;
                } else {
                    adminIncome += amountUSD;
                    lossCount++;
                }
            });

            report[key] = {
                adminIncome: adminIncome.toFixed(2),
                totalTrades,
                winCount,
                lossCount
            };
        }

        return res.status(200).json({
            success: true,
            report
        });

    } catch (error) {
        console.error("Income report error:", error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}


async function getRequestActionController(req, res) {
    const { requestId, status } = req.body
    try {
        const isExist = await Request.findById(requestId);
        if (!isExist) {
            return res.status(200).json({ message: "Request not found", success: false })
        }
        const request = await Request.findByIdAndUpdate(requestId, { status }, { new: true });

        return res.status(200).json({ message: 'Request updated', success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function deleteContactQueryController(req, res) {
    const id = req.params.id
    try {
        const findRequest = await FrontendSupport.findById(id)
        if (!findRequest) {
            return res.status(200).json({ message: 'Contact query not found', success: false })
        }
        const deleteContact = await FrontendSupport.findByIdAndDelete(id)
        if (!deleteContact) {
            return res.status(200).json({ message: 'Contact query not deleted', success: false })
        }
        if (fs.existsSync(findRequest.image)) {
            fs.unlinkSync(findRequest.image)
        }
        return res.status(200).json({ message: 'Request deleted', success: true })

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}

async function createPromoController(req, res) {
    const { bonusPercentage, name } = req.body
    try {
        const isExist = await PromoCode.findOne({ name })
        if (isExist) {
            return res.status(200).json({ message: 'Promo code already exist with this name', success: false })
        }
        const newPromo = await PromoCode.create({ bonusPercentage, name })
        if (newPromo) {
            return res.status(200).json({ message: 'Promo code created', success: true })
        }
        return res.status(200).json({ message: 'Promo code not created', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }

}
async function updatePromoController(req, res) {
    const { bonusPercentage, name, status, promoId } = req.body
    try {
        const isExist = await PromoCode.findOne({ name, _id: { $ne: promoId } })
        if (isExist) {
            return res.status(200).json({ message: 'Promo code already exist with this name', success: false })
        }
        const updatePromo = await PromoCode.findByIdAndUpdate(promoId, { bonusPercentage, name, status }, { new: true })
        if (updatePromo) {
            return res.status(200).json({ message: 'Promo code updated', success: true })
        }
        return res.status(200).json({ message: 'Promo code not updated', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }

}
async function getAllPromoCodeController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const findPromo = await PromoCode.find().sort({ createdAt: -1 }).limit(limit).skip(skip) || []
        const totalPromos = await PromoCode.countDocuments()
        const totalPages = Math.ceil(totalPromos / limit)
        const promoIds = findPromo.map(item => item._id)
        const usageCounts = await Deposit.aggregate([
            { $match: { promoId: { $in: promoIds } } },
            { $group: { _id: "$promoId", count: { $sum: 1 } } }
        ]);

        const usageMap = {};
        usageCounts.forEach(item => {
            usageMap[item._id.toString()] = item.count;
        });

        const promoDataWithUsage = findPromo.map(promo => ({
            ...promo.toObject(),
            usageCount: usageMap[promo._id.toString()] || 0
        }));

        return res.status(200).json({ message: 'Promo data fetched', promoData: promoDataWithUsage, totalPages, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function deletePromoController(req, res) {
    const id = req.params.id
    try {
        const isExist = await PromoCode.findById(id)
        if (isExist) {
            await PromoCode.findByIdAndDelete(id)
            return res.status(200).json({ message: 'Promo code deleted', success: true })
        }
        return res.status(200).json({ message: 'Promo code not found', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}

//              Notification
async function createNotificationController(req, res) {
    const { title, description, hindiTitle, hindiDescription, releaseDate } = req.body
    const toastImg = req.files['photo'] ? req.files['photo'][0] : null
    try {
        if (!toastImg) {
            return res.status(200).json({ message: "photo not uploaded", success: false })
        }
        const newNotification = await Notification.create({ title, description, hindiTitle, hindiDescription, releaseDate, photo: toastImg.path })
        if (newNotification) {
            await AuditLog.create({ title: `Notificaion created`, description: `${title} notification create which release on ${new Date(releaseDate)?.toDateString()}`, action: 'Create' })
            return res.status(200).json({ message: 'Notification code created', success: true })
        }
        return res.status(200).json({ message: 'Notification code not created', success: false })
    } catch (error) {
        if (toastImg && fs.existsSync(toastImg.path)) {
            fs.unlinkSync(toastImg.path)
        }
        return res.status(200).json({ message: error.message, success: false })
    }

}
async function updateNotificationController(req, res) {
    const { title, description, hindiTitle, hindiDescription, releaseDate, notificationId } = req.body
    const toastImg = req.files['photo'] ? req.files['photo'][0] : null
    try {
        const isExist = await Notification.findById(notificationId)
        if (!isExist) {
            return res.status(200).json({ message: 'Notification not found', success: false })
        }
        const insertData = { title, description, hindiTitle, hindiDescription, releaseDate }
        if (toastImg) {
            insertData.photo = toastImg.path
        }
        if (toastImg && fs.existsSync(isExist.photo)) {
            fs.unlinkSync(isExist.photo)
        }
        const updateNotification = await Notification.findByIdAndUpdate(notificationId, insertData, { new: true })
        if (updateNotification) {
            await AuditLog.create({ title: `Notificaion updated`, description: `${title} notification updated which release on ${new Date(releaseDate)?.toDateString()}`, action: 'Create' })
            return res.status(200).json({ message: 'Notification updated', success: true })
        }
        return res.status(200).json({ message: 'Notification not updated', success: false })
    } catch (error) {
        if (toastImg && fs.existsSync(toastImg.path)) {
            fs.unlinkSync(toastImg.path)
        }
        return res.status(200).json({ message: error.message, success: false })
    }

}
async function getAllNotificationController(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const skip = (page - 1) * limit;
        const findNotification = await Notification.find().sort({ createdAt: -1 }).limit(limit).skip(skip) || []
        const totalNotifications = await Notification.countDocuments()
        const totalPages = Math.ceil(totalNotifications / limit)
        return res.status(200).json({ message: 'Notification data fetched', notificationData: findNotification, totalPages, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function deleteNotificationController(req, res) {
    const id = req.params.id
    try {
        const isExist = await Notification.findById(id)
        if (isExist) {
            await AuditLog.create({ title: `Notificaion delete`, description: `${isExist.title} notification delete which release on ${new Date(releaseDate)?.toDateString()}`, action: 'Delete' })

            await Notification.findByIdAndDelete(id)
            if (fs.existsSync(isExist.photo)) {
                fs.unlinkSync(isExist.photo)
            }
            return res.status(200).json({ message: 'Notification deleted', success: true })
        }
        return res.status(200).json({ message: 'Notification not found', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}

async function websiteSettingController(req, res) {
    const { minTradeAmount, maxTradeAmount, demoAmount, firstBonus, depositBonus, profitPercent, dollerToInr, commission } = req.body
    try {
        const isExist = await WebsiteSetting.findOne()
        if (isExist) {
            const update = await WebsiteSetting.findByIdAndUpdate(isExist._id, { minTradeAmount, depositBonus, maxTradeAmount, demoAmount, firstBonus, profitPercent, dollerToInr, commission }, { new: true })
            return res.status(200).json({ message: "setting updated", success: true })
        } else {
            const create = await WebsiteSetting.create({ minTradeAmount, depositBonus, maxTradeAmount, demoAmount, firstBonus, profitPercent, dollerToInr, commission })
            return res.status(200).json({ message: "setting created", success: true })
        }
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false })
    }
}
async function getWebsiteSettingController(req, res) {
    try {
        const isExist = await WebsiteSetting.findOne() || {}
        return res.status(200).json({ message: "setting fetched", setting: isExist, success: true })
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false })
    }
}
async function saveStaffData(req, res) {
    const { password } = req.body;
    try {
        const isExist = await Staff.findOne({ email: req.body.email });
        if (isExist) return res.status(200).json({ message: "Staff already exist", success: false })
        const hashPassword = await bcrypt.hash(password, 10)
        const data = { ...req.body, password: hashPassword }
        const isStaff = await Staff.create(data);
        if (isStaff) {
            return res.status(200).json({
                success: true,
                message: "Staff data created",
            });
        } else {
            return res.status(200).json({
                success: false,
                message: "Staff data not updated",
            });
        }
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
async function updateStaffData(req, res) {
    const { password } = req.body
    try {
        const isExist = await Staff.findById(req.body._id);
        if (!isExist) return res.status(200).json({ message: "Staff not exist", success: false })
        let data = { ...req.body }
        if (password) {
            data.password = await bcrypt.hash(password, 10)
        }
        const isStaff = await Staff.findByIdAndUpdate(req.body._id, data, { new: true });
        if (isStaff) {
            return res.status(200).json({
                success: true,
                message: "Staff data updated",
            });
        } else {
            return res.status(200).json({
                success: false,
                message: "Staff data not updated",
            });
        }
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
async function deleteStaffData(req, res) {
    try {
        const isExist = await Staff.findById(req.params.id);
        if (!isExist) return res.status(200).json({ message: "Staff not exist", success: false })
        const isStaff = await Staff.findByIdAndDelete(req.params.id);
        if (isStaff) {
            return res.status(200).json({
                success: true,
                message: "Staff deleted",
            });
        } else {
            return res.status(200).json({
                success: false,
                message: "Staff not deleted",
            });
        }
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
async function getAllStaffData(req, res) {
    try {
        const page = parseInt(req.query.page);
        const limit = parseInt(req.query.limit);
        const search = req.query.search || '';

        const skip = (page - 1) * limit;

        // Build a dynamic filter for search
        const searchFilter = search
            ? {
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { email: { $regex: search, $options: 'i' } },
                ]
            }
            : {};

        // Find users with optional search
        const findUser = await Staff.find(searchFilter)
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const totalUsers = await Staff.countDocuments(searchFilter);
        const totalPages = Math.ceil(totalUsers / limit);

        return res.status(200).json({
            message: 'Staff data fetched',
            userData: findUser,
            totalPages,
            success: true
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message || 'Internal Server Error',
            success: false
        });
    }
}
async function getConversations(req, res) {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const conversations = await Chat.aggregate([
            {
                $sort: { createdAt: -1 }
            },
            {
                $group: {
                    _id: "$userId",
                    lastMessage: { $first: "$message" },
                    lastMessageTime: { $first: "$createdAt" }
                }
            },
            {
                $skip: skip
            },
            {
                $limit: limit
            }
        ]);

        // Populate user details manually
        const populatedConversations = await Chat.populate(conversations, {
            path: "_id",
            model: "user",
            select: "photo nickName email"
        });

        const totalUsers = await Chat.distinct("userId");

        return res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalUsers.length / limit),
            totalUsers: totalUsers.length,
            data: populatedConversations
        });

    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false
        });
    }
}
async function getChatsByUser(req, res) {
    try {
        const { userId } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;

        const skip = (page - 1) * limit;

        const messages = await Chat.find({ userId })
            .sort({ createdAt: 1 }) // latest first
            .skip(skip)
            .limit(limit);

        const totalMessages = await Chat.countDocuments({ userId });

        return res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalMessages / limit),
            totalMessages,
            data: messages // reverse so UI me oldest → newest dikhe
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
}
async function chatFileController(req, res) {
    try {
        const fileUrl = `/uploads/chat/${req.file.filename}`;

        return res.status(200).json({
            success: true,
            fileUrl
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message,
            success: false
        });
    }
}
export const addOrUpatePaymentInfo = async (req, res) => {
    try {
        const { qrType, name, description } = req.body;

        const qr =
            req.files.find(file => file.fieldname === "qr")?.path || null;

        const method = JSON.parse(req.body.method);

        const processedMethod = method.map((m, i) => {

            const iconFile = req.files.find(
                file => file.fieldname === `methodIcon_${i}`
            );

            return {
                ...m,
                icon: iconFile ? iconFile.path : m.icon || null,
            };
        });

        const isExist = await PaymentInfo.findOne().sort({ createdAt: -1 });

        await PaymentInfo.create({
            qrType,
            name,
            description,
            method: processedMethod,
            qr: qr || isExist?.qr || null,
        });

        return res.status(201).json({
            success: true,
            message: "Payment data saved successfully",
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message || "Something went wrong",
        });
    }
};
export async function actionDepositController(req, res) {

    try {
        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
        const exchangeRate = websiteData.dollerToInr || process.env.USD_TO_INR || 83; // Static rate — change or make dynamic as needed
        const findUser = await User.findById(req.body.userId);
        if (!findUser) {
            return res.status(200).json({ message: "User not exist", success: false });
        }
        const isDepsoit = await Deposit.findByIdAndUpdate(req.body.depositId, { status: req.body.status, amountToDeposit: req.body.amountToDeposit }, { new: true });
        if (!isDepsoit) {
            return res.status(200).json({ message: "Deposit request not exist", success: false });
        }
        if (req.body.status === "complete") {
            let bonusAmount = 0;
            const completedDeposits = await Deposit.countDocuments({
                userId: req.body.userId,
                status: "complete"
            });

            if (completedDeposits === 1) {
                bonusAmount =
                    Number(req.body.amountToDeposit) *
                    (Number(websiteData.depositBonus) / 100);

                await User.findByIdAndUpdate(
                    req.body.userId,
                    { $inc: { demoAmount: Number(bonusAmount) } },
                    { new: true }
                );
            }

            if (findUser.currency == isDepsoit.currency) {
                await User.findByIdAndUpdate(
                    req.body.userId,
                    { $inc: { liveAmount: Number(req.body.amountToDeposit) } },
                    { new: true }
                );
            } else {
                const amountInUserCurrency = isDepsoit.currency === 'inr' ? req.body.amountToDeposit / exchangeRate : req.body.amountToDeposit * exchangeRate;
                const liveAmount = Number(findUser.liveAmount || 0) + amountInUserCurrency;
                await User.findByIdAndUpdate(req.body.userId, { liveAmount }, { new: true });
            }
            if (findUser.fcmToken) {
                let title = "Deposit Successful"
                let body = `Your deposit of ${req.body.amountToDeposit} ${isDepsoit.currency.toUpperCase()} has been completed successfully.`
                await sendNotification([findUser.fcmToken], title, body);
            }
        }
        return res.status(200).json({
            message: "Deposit request updated successfully",
            deposit: isDepsoit,
            success: true,
        });

    } catch (error) {

        return res.status(500).json({ message: "Server error", error: error.message, success: false });
    }
}
async function getUserDataController(req, res) {
    const id = req.params.id;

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
        ] = await Promise.all([
            User.findById(id).select('-password -googleId').populate('levelId').lean(),
            UserSetting.findOne({ userId: id }).lean(),
            JoinTrade.find({ userId: id }).limit(10).sort({ createdAt: -1 }).lean(),
            JoinTournament.find({ userId: id }).sort({ createdAt: -1 }).populate('tournamentId').lean(),
            JoinTrade.countDocuments({ userId: id }),
            Order.countDocuments({ userId: id }),
            Order.find({ userId: id }).limit(10).sort({ createdAt: -1 }).lean(),
            Kyc.findOne({ userId: id }).lean()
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
        });

    } catch (error) {
        console.log("errt", error)
        return res.status(200).json({ message: error.message, success: false });
    }
}
async function updateUserController(req, res) {
    const { userId, isKycVerify, email, dob, currency, country, phone, photo, nickName, lastName, aadhar, address, liveAmount, demoAmount, status } = req.body;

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
export { adminLoginController, adminProfileController, getAdminProfileController, getAllUserController, adminDashboardController }
export { createNotificationController, getAllNotificationController, updateNotificationController, deleteNotificationController }
export { websiteSettingController, getWebsiteSettingController, saveStaffData, updateStaffData, deleteStaffData, getAllStaffData }
export {
    withdrawStatusController, walletActionController, kycActionController, userActionController, getTransactionController, getContactQueryController,
    deleteContactQueryController, getAllTradeController, getAllPromoCodeController, deletePromoController, createPromoController, updatePromoController,
    getWithdrawController, incomeReportController, getAuditLogController, getAllUserRequestController, getRequestActionController, getUserLogController,
    getPanelSetting, getAllKycController, getAllLiveTradeController, getAllOrderController, getConversations, getChatsByUser, chatFileController, getUserDataController,
    updateUserController
}
export default incomeReportController;
