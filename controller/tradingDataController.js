import ApplyMarket from "../models/ApplyMarket.js"
import AuditLog from "../models/AuditLogs.js"
import JoinTournament from "../models/JoinTournament.js"
import Market from "../models/Market.js"
import ReadNotification from "../models/ReadNotification.js"
import Notification from "../models/Notification.js"
import Tournament from "../models/Tournament.js"
import User from "../models/User.js"
import fs from 'fs'
import Deposit from "../models/Deposit.js"
import PromoCode from "../models/PromoCode.js"
import WebsiteSetting from "../models/WebsiteSetting.js"

async function getTournamentDataController(req, res) {
    const id = req.params.id
    try {
        const findTournament = await Tournament.findById(id)
        if (findTournament.length == 0) {
            return res.status(200).json({ message: 'tournament not exists', success: false })
        }

        const joinUsers = await JoinTournament.find({ tournamentId: id })
            .sort({ rank: 1, createdAt: -1 })
            .populate('userId','nickName photo')
            .lean();
        return res.status(200).json({ message: 'tournament fetched', tournament: findTournament, joinUsers, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function updateTournamentController(req, res) {
    const { tournamentId, name, description, hindiName, hindiDescription, startTime, endTime, prizePool, numberOfRebuys, duration, rebyCost, entryFee, prizePosition, status } = req.body;
    try {
        const findTournament = await Tournament.findById(tournamentId)
        if (!findTournament) {
            return res.status(200).json({ message: 'tournament not exist', success: false })
        }
        const updateTournament = await Tournament.findByIdAndUpdate(tournamentId, {
            name, description, hindiName, hindiDescription, startTime, endTime, prizePool, numberOfRebuys, duration, rebyCost, entryFee, prizePosition, status
        }, { new: true })
        if (updateTournament) {
            await AuditLog.create({ title: `${name} Tournament updated`, description: `${name} tournament updated `, action: 'Update' })
            return res.status(200).json({ message: "tournament updated", success: true })
        }
        return res.status(200).json({ message: 'tournament data not updated', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getTournamentController(req, res) {
    try {
        const findTournament = await Tournament.find() || [];
        if (findTournament.length == 0) {
            return res.status(200).json({ message: 'Tournament not exists', success: false });
        }
        const tournamentWithParticipants = await Promise.all(
            findTournament.map(async (tournament) => {
                const participantsCount = await JoinTournament.countDocuments({ tournamentId: tournament._id });
                const updatedTournament = { ...tournament.toObject(), participantsCount };

                return updatedTournament;
            })
        );

        return res.status(200).json({
            message: 'Tournaments fetched successfully',
            allTournament: tournamentWithParticipants,
            success: true
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false });
    }
}

async function getCompletedTournamentController(req, res) {
    try {
        const findTournament = await Tournament.find({ status: 'completed' }) || []
        if (findTournament.length == 0) {
            return res.status(200).json({ message: 'tournament not exists', success: false })
        }
        return res.status(200).json({ message: 'tournament  fetched', allTournament: findTournament, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function addTournamentController(req, res) {
    const { name, description, hindiName, hindiDescription, startTime, endTime, prizePool, numberOfRebuys, duration, rebyCost, entryFee, prizePosition } = req.body;
    try {
        // const findTournament = await Tournament.findOne({type})
        // if (findTournament) {
        //     return res.status(200).json({ message: 'tournament already exist with this type', success: false })
        // }       
        const TournamentRequest = await Tournament.create({ name, description, hindiName, hindiDescription, startTime, endTime, prizePool, numberOfRebuys, duration, rebyCost, entryFee, prizePosition })
        if (TournamentRequest) {
            await AuditLog.create({ title: `${name} Tournament created `, description: `${name} tournament created with ${entryFee} entry fee`, action: 'Create' })
            return res.status(200).json({ message: "tournament created", success: true })
        }
        return res.status(200).json({ message: 'tournament not created', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function deleteTournamentController(req, res) {
    const id = req.params.id
    try {
        const findTournament = await Tournament.findById(id)
        if (findTournament.length == 0) {
            return res.status(200).json({ message: 'tournament not exists', success: false })
        }
        const isDelete = await Tournament.findByIdAndDelete(id)
        if (isDelete) {
            await JoinTournament.deleteMany({ tournamentId: id })
            await AuditLog.create({ title: "Tournament deleted", description: `${findTournament?.name} tournament deleted`, action: 'Delete' })
            return res.status(200).json({ message: 'tournament deleted', success: true })
        }
        return res.status(200).json({ message: 'tournament not deleted', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}

async function joinTournamentController(req, res) {
    const { tournamentId, userId } = req.body;

    try {
        const findTournament = await Tournament.findById(tournamentId);
        if (!findTournament || findTournament.status === 'pending' || findTournament.status === 'completed') {
            return res.status(200).json({ message: 'Tournament not available', success: false });
        }

        const findUser = await User.findById(userId);
        if (!findUser) {
            return res.status(200).json({ message: 'User not found', success: false });
        }

        const alreadyJoined = await JoinTournament.findOne({ userId, tournamentId });
        if (alreadyJoined) {
            return res.status(200).json({ message: 'Tournament already joined', success: false });
        }

        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
        const exchangeRate = Number(websiteData.dollerToInr) || process.env.USD_TO_INR

        // Determine the entry fee in the user's currency
        const finalAmount = findUser.currency === 'inr'
            ? findUser.liveAmount / exchangeRate
            : findUser.liveAmount;
        // Check if user has enough balance
        if (finalAmount < findTournament.entryFee) {
            return res.status(200).json({ message: 'Insufficient balance', success: false });
        }

        // Deduct entry fee and save
        const deductAmount = finalAmount - findTournament.entryFee;
        findUser.liveAmount -= findUser.currency == 'usd' ? deductAmount : deductAmount * exchangeRate
        await findUser.save();

        // Create join tournament entry
        const joinTournament = await JoinTournament.create({ tournamentId, userId });

        if (joinTournament) {
            return res.status(200).json({ message: 'Tournament joined successfully', success: true });
        }

        return res.status(200).json({ message: 'Failed to join tournament', success: false });

    } catch (error) {
        console.error('Join Tournament Error:', error);
        return res.status(500).json({ message: 'Internal server error', success: false });
    }
}

async function getUserTournamentController(req, res) {
    const userId = req.params.id
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exists', success: false })
        }
        const findJoinTournament = await JoinTournament.find({ userId }).populate('userId').populate('tournamentId') || []
        if (findJoinTournament.length == 0) {
            return res.status(200).json({ message: 'Tournament not joined', success: false })
        }
        return res.status(200).json({ message: 'user tournament fetched', userTournament: findJoinTournament, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getUserNotificationController(req, res) {
    const userId = req.params.id
    try {
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exists', success: false })
        }
        const allNotifications = await Notification.find({ releaseDate: { $gte: findUser.createdAt } }).sort({ createdAt: -1 }) || []
        const readNotifications = await ReadNotification.find({ userId })
        const readIds = readNotifications.map(r => r.notificationId.toString());
        const unreadNotifications = allNotifications.filter(
            (n) => !readIds.includes(n._id.toString())
        );
        return res.status(200).json({ message: 'user tournament fetched', notificationData: unreadNotifications, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getDepositPromoController(req, res) {
    const userId = req.params.id;
    try {
        const findUser = await User.findById(userId);
        if (!findUser) {
            return res.status(200).json({ message: 'User does not exist', success: false });
        }
        const allPromos = await PromoCode.find()
        const appliedPromoCodes = await Deposit.find({ userId, promoId: { $ne: null } }).select('promoId');
        const usedPromoIds = appliedPromoCodes.map(p => p.promoId?.toString());
        const unusedPromos = allPromos.filter(
            promo => !usedPromoIds.includes(promo.promoId?.toString() || promo._id.toString())
        );

        return res.status(200).json({
            message: 'Available promos fetched',
            promoData: unusedPromos,
            success: true
        });

    } catch (error) {
        return res.status(200).json({ message: error.message, success: false });
    }
}

//          Market Data 
async function getMarketDataController(req, res) {
    const id = req.params.id
    try {
        const findMarket = await Market.findById(id)
        if (findMarket.length == 0) {
            return res.status(200).json({ message: 'market not exists', success: false })
        }
        return res.status(200).json({ message: 'market fetched', market: findMarket, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function updateMarketController(req, res) {
    const { marketId, name, description, hindiName, hindiDescription, promoCode, walletType, amount, photo } = req.body;
    const marketPhoto = req.files['photo'] ? req.files['photo'][0] : null;
    const promos = promoCode
        .split(',')
        .map(code => code.trim())
        .filter(code => code.length > 0);
    try {
        const findMarket = await Market.findById(marketId)
        if (!findMarket) {
            return res.status(200).json({ message: 'market not exist', success: false })
        }
        const insertData = { name, description, hindiName, hindiDescription, promoCode: promos, walletType, amount }
        if (marketPhoto && fs.existsSync(findMarket.photo)) {
            fs.unlinkSync(findMarket.photo)
            insertData.photo = marketPhoto.path
        }
        const updateMarket = await Market.findByIdAndUpdate(marketId, insertData, { new: true })
        if (updateMarket) {
            await AuditLog.create({ title: `${name} Market updated`, description: `${name} market updated `, action: 'Update' })
            return res.status(200).json({ message: "market updated", success: true })
        }
        return res.status(200).json({ message: 'market data not updated', success: false })
    } catch (error) {
        if (marketPhoto && fs.existsSync(marketPhoto.path)) {
            fs.unlinkSync(marketPhoto.path)
        }
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getMarketController(req, res) {
    try {
        const findMarket = await Market.find().sort({ createdAt: -1 }) || [];
        if (findMarket.length == 0) {
            return res.status(200).json({ message: 'Market not exists', success: false });
        }

        return res.status(200).json({
            message: 'Markets fetched successfully',
            allMarket: findMarket,
            success: true
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false });
    }
}
async function applyMarketController(req, res) {
    const { marketId, userId, code } = req.body
    try {
        const findMarket = await Market.findById(marketId);
        if (!findMarket) {
            return res.status(200).json({ message: 'Market not exists', success: false });
        }
        const findUser = await User.findById(userId)
        if (!findUser) {
            return res.status(200).json({ message: 'User not exists', success: false });
        }
        const isCode = findMarket.promoCode.some(item => item?.toUpperCase() == code?.toUpperCase())
        if (!isCode) {
            return res.status(200).json({ message: "Invalid code", success: false })
        }
        const appliedAlready = await ApplyMarket.findOne({ userId, marketId })
        if (appliedAlready) {
            return res.status(200).json({ message: "Already applied", success: false })
        }
        const currency = findUser.currency || 'usd'
        const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
        const exchangeRate = websiteData.dollerToInr || process.env.USD_TO_INR || 90
        const marketAmount = Number(findMarket.amount) || 0;
        let finalAmount = marketAmount;
        if (currency.toLowerCase() === 'inr') {
            finalAmount = marketAmount * exchangeRate;
        }
        if (findMarket.walletType === 'live') {
            findUser.liveAmount = (Number(findUser.liveAmount) || 0) + finalAmount;
        }

        if (findMarket.walletType === 'demo') {
            findUser.demoAmount = (Number(findUser.demoAmount) || 0) + finalAmount;
        }
        await ApplyMarket.create({ userId, marketId, code, amount: findMarket.amount, status: 'success' })
        await findUser.save()
        return res.status(200).json({
            message: 'Promo applied successfully',
            success: true
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false });
    }
}

async function addMarketController(req, res) {
    const { name, description, hindiName, hindiDescription, promoCode, walletType, amount } = req.body;
    const marketPhoto = req.files['photo'] ? req.files['photo'][0] : null;
    const promos = promoCode
        .split(',')
        .map(code => code.trim()) // Remove extra spaces
        .filter(code => code.length > 0);
    try {
        const marketRequest = await Market.create({ name, amount, hindiName, hindiDescription, description, promoCode: promos, walletType, photo: marketPhoto.path })
        if (marketRequest) {
            await AuditLog.create({ title: `${name} Market created `, description: `${name} market created with ${amount}`, action: 'Create' })
            return res.status(200).json({ message: "market created", success: true })
        }
        return res.status(200).json({ message: 'market not created', success: false })
    } catch (error) {
        if (marketPhoto && fs.existsSync(marketPhoto.path)) {
            fs.unlinkSync(marketPhoto.path)
        }
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function deleteMarketController(req, res) {
    const id = req.params.id
    try {
        const findMarket = await Market.findById(id)
        if (findMarket.length == 0) {
            return res.status(200).json({ message: 'market not exists', success: false })
        }
        const isDelete = await Market.findByIdAndDelete(id)
        if (isDelete) {
            if (fs.existsSync(findMarket.photo)) {
                fs.unlinkSync(findMarket.photo)
            }
            await AuditLog.create({ title: "Market deleted", description: `${findMarket?.name} market deleted`, action: 'Delete' })
            return res.status(200).json({ message: 'market deleted', success: true })
        }
        return res.status(200).json({ message: 'market not deleted', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
export { addTournamentController, getTournamentController, getCompletedTournamentController, getTournamentDataController, updateTournamentController, deleteTournamentController }
export { joinTournamentController, getDepositPromoController, getUserTournamentController, getUserNotificationController }
export { addMarketController, getMarketController, getMarketDataController, updateMarketController, deleteMarketController, applyMarketController }