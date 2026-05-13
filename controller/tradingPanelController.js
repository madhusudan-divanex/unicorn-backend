import Level from "../models/Level.js"
import Faq from "../models/Faq.js"
import WithdrawTerms from "../models/WithdrawTerms.js"
import User from "../models/User.js"
import fs from 'fs'
import AuditLog from "../models/AuditLogs.js"
import PaymentInfo from "../models/PaymentInfo.js"
async function getFaqDataController(req, res) {
    const id = req.params.id
    try {
        const findFaq = await Faq.findById(id)
        if (findFaq.length == 0) {
            return res.status(200).json({ message: 'faq not exists', success: false })
        }
        return res.status(200).json({ message: 'faq fetched', faqs: findFaq, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function updateFaqController(req, res) {
    let { type,hindiType, content, faqId } = req.body;
    const faqImg = req.files["image"] ? req.files["image"][0] : null;
    try {
        const findFaq = await Faq.findById(faqId)
        if (!findFaq) {
            return res.status(200).json({ message: 'faq not exist', success: false })
        }
        if (typeof content === 'string') {
            content = JSON.parse(content);
        }
        const data = { type, hindiType ,content }
        if (faqImg) {
            data.image = faqImg.path
            if (findFaq.image && fs.existsSync(findFaq.image)) {
                fs.unlinkSync(findFaq.image)
            }
        }
        const updateFaq = await Faq.findByIdAndUpdate(faqId, data, { new: true })
        if (updateFaq) {
            return res.status(200).json({ message: "faq updated", success: true })
        }
        return res.status(200).json({ message: 'faq data not updated', success: false })
    } catch (error) {
        console.log(error)
        if (faqImg && fs.existsSync(faqImg.path)) {
            fs.unlinkSync(faqImg.path)
        }
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getFaqController(req, res) {
    try {
        const findFaq = await Faq.find() || []
        if (findFaq.length == 0) {
            return res.status(200).json({ message: 'faq not exists', success: false })
        }
        return res.status(200).json({ message: 'faq  fetched', allFaq: findFaq, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function addFaqController(req, res) {
    let { type,hindiType, content } = req.body;
    const faqImg = req.files["image"] ? req.files["image"][0] : null;
    try {
        const findFaq = await Faq.findOne({ type })
        if (findFaq) {
            return res.status(200).json({ message: 'faq already exist with this type', success: false })
        }
        if (typeof content === 'string') {
            content = JSON.parse(content);
        }
        const data = { type,hindiType, content }
        if (faqImg) {
            data.image = faqImg.path
        }
        const faqRequest = await Faq.create(data)
        if (faqRequest) {
            return res.status(200).json({ message: "faq created", success: true })
        }
        return res.status(200).json({ message: 'faq not created', success: false })
    } catch (error) {
        if (faqImg && fs.existsSync(faqImg.path)) {
            fs.unlinkSync(faqImg.path);
        }
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function deleteFaqController(req, res) {
    const id = req.params.id
    try {
        const findFaq = await Faq.findById(id)
        if (findFaq.length == 0) {
            return res.status(200).json({ message: 'faq not exists', success: false })
        }
        const isDelete = await Faq.findByIdAndDelete(id)
        if (isDelete) {
            if (fs.existsSync(findFaq.image)) {
                fs.unlinkSync(findFaq.image)
            }
            return res.status(200).json({ message: 'faq deleted', success: true })
        }
        return res.status(200).json({ message: 'faq not deleted', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}

//          Level
async function getLevelDataController(req, res) {
    const id = req.params.id
    try {
        const findLevel = await Level.findById(id)
        if (findLevel.length == 0) {
            return res.status(200).json({ message: 'level not exists', success: false })
        }
        return res.status(200).json({ message: 'level fetched', level: findLevel, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function updateLevelController(req, res) {
    const { levelId, name, description,hindiName,hindiDescription, commissionDiscount, fundsWithdraw, deposit, maxTradeAmount, maxOpenPosition, rateOfReturn } = req.body;
    try {
        const findLevel = await Level.findById(levelId)
        if (!findLevel) {
            return res.status(200).json({ message: 'level not exist', success: false })
        }
        const updateLevel = await Level.findByIdAndUpdate(levelId, {
            name, description,hindiName,hindiDescription, commissionDiscount, fundsWithdraw, deposit, maxTradeAmount, maxOpenPosition, rateOfReturn
        }, { new: true })
        if (updateLevel) {
            await AuditLog.create({ title: `${name} Level updated`, description: `${name} level updated with depsit ${deposit}`, action: 'Update' })
            return res.status(200).json({ message: "level updated", success: true })
        }
        return res.status(200).json({ message: 'level data not updated', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getLevelController(req, res) {
    try {
        const findLevel = await Level.find().sort({ deposit: +1 }) || []
        if (findLevel.length == 0) {
            return res.status(200).json({ message: 'level not exists', success: false })
        }
        return res.status(200).json({ message: 'level  fetched', allLevel: findLevel, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getLevelWithUsersController(req, res) {
    try {
        const totalUsers = await User.countDocuments();
        const levelsWithUsers = await User.aggregate([
            {
                $group: {
                    _id: "$levelId",
                    userCount: { $sum: 1 }
                }
            },
            {
                $lookup: {
                    from: "levels",
                    localField: "_id",
                    foreignField: "_id",
                    as: "levelInfo"
                }
            },
            {
                $unwind: "$levelInfo"
            },
            {
                $project: {
                    _id: 0,
                    levelId: "$levelInfo._id",
                    levelName: "$levelInfo.name",
                    userCount: 1
                }
            }
        ]);

        return res.status(200).json({
            message: "Levels with user counts fetched",
            levelsWithUsers,
            totalUsers,
            success: true
        });
    } catch (error) {
        return res.status(500).json({ message: error.message, success: false });
    }
}

async function addLevelController(req, res) {
    const { name, description,hindiName,hindiDescription, commissionDiscount, fundsWithdraw, deposit, maxTradeAmount, maxOpenPosition, rateOfReturn } = req.body;
    try {
        const findLevel = await Level.findOne({ name })
        if (findLevel) {
            return res.status(200).json({ message: 'level already exist with this name', success: false })
        }
        const addLevel = await Level.create({ name, description,hindiName,hindiDescription, commissionDiscount, fundsWithdraw, deposit, maxTradeAmount, maxOpenPosition, rateOfReturn })
        if (addLevel) {
            await AuditLog.create({ title: `${name} Level created`, description: `${name} level created with depsit ${deposit}`, action: 'Create' })
            return res.status(200).json({ message: "level created", success: true })
        }
        return res.status(200).json({ message: 'level not created', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function deleteLevelController(req, res) {
    const id = req.params.id
    try {
        const findLevel = await Level.findById(id)
        if (!findLevel) {
            return res.status(200).json({ message: 'level not exists', success: false })
        }
        const isDelete = await Level.findByIdAndDelete(id)
        if (isDelete) {
            await AuditLog.create({ title: `${findLevel.name} Level deleted`, description: `${findLevel.name} level created with depsit ${findLevel.deposit}`, action: 'Delete' })
            return res.status(200).json({ message: 'level deleted', success: true })
        }
        return res.status(200).json({ message: 'level not deleted', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}

//          Withdraw and deposite term 
async function addWithdrawTermController(req, res) {
    const { minWithdrawAmount, maxWithdrawAmount, minDepositeAmount, fee, isKycRequired, withdrawSchedule } = req.body;
    try {
        const findTerm = await WithdrawTerms.findOne()
        if (findTerm) {
            await WithdrawTerms.findByIdAndUpdate(findTerm._id, { minWithdrawAmount, maxWithdrawAmount, minDepositeAmount, fee, isKycRequired, withdrawSchedule }, { new: true })
            return res.status(200).json({ message: 'Term data updated', success: true })
        }
        const updateTerm = await WithdrawTerms.create({
            minWithdrawAmount, maxWithdrawAmount, minDepositeAmount, fee, isKycRequired, withdrawSchedule
        })
        if (updateTerm) {
            await AuditLog.create({ title: `Withdraw Term Updated`, description: `Withdraw Term updated`, action: 'Update' })
            return res.status(200).json({ message: "Term created", success: true })
        }
        return res.status(200).json({ message: 'Term data not updated', success: false })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
async function getWithdrawTermController(req, res) {
    try {
        const [findTerm,findPayment] = await Promise.all([
            WithdrawTerms.findOne().sort({ createdAt: -1 }),
            PaymentInfo.findOne().sort({ createdAt: -1 })
        ]) || {}

        return res.status(200).json({ message: 'Term  fetched', term: findTerm, payment: findPayment, success: true })
    } catch (error) {
        return res.status(200).json({ message: error.message, success: false })
    }
}
export { addFaqController, getFaqController, getFaqDataController, updateFaqController, deleteFaqController }
export { addLevelController, getLevelController, getLevelDataController, updateLevelController, deleteLevelController }
export { addWithdrawTermController, getWithdrawTermController, getLevelWithUsersController }