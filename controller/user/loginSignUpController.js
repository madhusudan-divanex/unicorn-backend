
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { verificationMail } from "../../mail/verificatiomMail.js";
import User from '../../models/User.js';
import UserSetting from '../../models/UserSetting.js';
import Deposit from '../../models/Deposit.js';
import Request from '../../models/Request.js';
import fs from 'fs'
import Level from '../../models/Level.js';
import JoinTournament from '../../models/JoinTournament.js';
import AuditLog from '../../models/AuditLogs.js';
import LoginUser from '../../models/LoginUser.js';
import Admin from '../../models/Admin.js';
import { allInOne } from '../../mail/AllInOne.js';
import Code from '../../models/Code.js';
import JoinTrade from '../../models/JoinTrade.js';
import Withdraw from '../../models/Withdraw.js';
import Kyc from '../../models/Kyc.js';
import ApplyMarket from '../../models/ApplyMarket.js';
import ReadNotification from '../../models/ReadNotification.js';
import WebsiteSetting from '../../models/WebsiteSetting.js';
async function signUpUserController(req, res) {
  const { email, password, dob, currency, country, phone, referedBy } = req.body;
  try {
    const findUser = await User.findOne({ email });
    if (findUser) {
      return res.status(200).json({ message: "User already exist", success: false });
    }
    const hashPassword = await bcrypt.hash(password, 10);
    const levelData = await Level.findOne({ deposit: 0 })
    const websiteData = await WebsiteSetting.findOne().sort({ createdAt: -1 })
    const newUser = await User.create({ referedBy, email, demoAmount: websiteData.demoAmount || 7000, password: hashPassword, levelId: levelData._id || null, dob, currency, country, phone })
    const nickName = newUser._id.toString().slice(-8);
    await User.findByIdAndUpdate(newUser._id, { nickName: `#${nickName}` });
    const code = generateOTP()
    const codeExist = await Code.findOne({ userId: newUser._id })
    if (codeExist) {
      await Code.findByIdAndUpdate(codeExist._id, { code }, { new: true })
    } else {
      await Code.create({ userId: newUser._id, code })
    }
    const message = `
      Hi ${nickName},

Your One-Time Password (OTP) for verification is:

🔢 OTP: ${code}

Please enter this code in the app/website to complete your verification.  
This OTP is valid for 10 minutes.

If you didn’t request this code, please ignore this email.

Thanks,  
Unicorn Options Team `
    await allInOne(email, 'You OTP for Unicorn Options', message)

    return res.status(200).json({
      message: "Signup success",
      user: newUser,
      success: true,
    });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: "Validation error",
        errors: validationErrors,
        success: false
      });
    }
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function adminUserSignUpController(req, res) {
  const { email, password, dob, currency, isKycVerify, country, phone, photo, aadhar, address, nickName, lastName, liveAmount, demoAmount } = req.body;
  const userPhoto = req.files["photo"] ? req.files["photo"][0] : null;
  try {
    const findUser = await User.findOne({ email });
    if (findUser) {
      return res.status(200).json({ message: "User already exist", success: false });
    }
    const isNickName = await User.findOne({ nickName });
    if (isNickName) {
      return res.status(200).json({ message: "Nick name is already exist", success: false });
    }
    const hashPassword = await bcrypt.hash(password, 10);
    const levelData = await Level.findOne({ deposit: 0 })
    const newUser = await User.create({ email, dob, liveAmount, isKycVerify, demoAmount, currency, country, phone, photo: userPhoto.path, aadhar, address, nickName, lastName, password: hashPassword, levelId: levelData._id || null, })
    await AuditLog.create({ title: "User created", description: `${nickName} user created with email ${email} by admin`, action: 'Create' })
    return res.status(200).json({
      message: "User created successfully",
      user: newUser,
      success: true,
    });

  } catch (error) {
    if (fs.existsSync(userPhoto.path)) {
      fs.unlinkSync(userPhoto.path)
    }
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: "Validation error",
        errors: validationErrors,
        success: false
      });
    }
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function verifySignUpMailController(req, res) {
  const email = req.params.email;
  try {
    const findUser = await User.findOne({ email: email });
    if (findUser) {
      await User.findByIdAndUpdate(findUser._id, { isKycVerify: true }, { new: true })
      return res.status(200).json({
        message: "Mail verified",
        success: true,
      });
    }
    return res.status(200).json({
      message: "Verification faild",
      success: false,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function codeMailController(req, res) {
  const userId = req.params.id;
  try {
    const findUser = await User.findById(userId);
    if (findUser) {
      const code = generateOTP()
      const codeExist = await Code.findOne({ userId })
      if (codeExist) {
        await Code.findByIdAndUpdate(codeExist._id, { code }, { new: true })
      } else {
        await Code.create({ userId, code })
      }
      const message = `
      Hi ${findUser.nickName},

Your One-Time Password (OTP) for verification is:

🔢 OTP: ${code}

Please enter this code in the app/website to complete your verification.  
This OTP is valid for 10 minutes.

If you didn’t request this code, please ignore this email.

Thanks,  
Binary Trading Team `
      await allInOne(findUser.email, 'You OTP for binary trading', message)
      return res.status(200).json({
        message: "Mail verified",
        success: true,
      });
    }
    return res.status(200).json({
      message: "user not found",
      success: false,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function passwordMailController(req, res) {
  const email = req.params.email;
  try {
    const findUser = await User.findOne({ email: email });
    if (findUser) {
      const token = await jwt.sign({ user: findUser._id }, process.env.JWT_SECRET, { expiresIn: '1h' })
      const subject = 'Reset Your Password – Link Expires in 1 Hour ⏱️'
      const message = `Hi ${findUser?.nickName},
        We received a request to reset your password. Click the button below to create a new one:
        🔗 ${process.env.BASE_URL}/forgot-password/${token}
        This link will expire in 1 hour for your security. If the link expires, you’ll need to request a new password reset.
        If you didn’t request a password reset, you can safely ignore this email – your account is secure 🔒.
        Thanks,
        Binary Trading Team`
      await allInOne(email, subject, message)
      return res.status(200).json({
        message: "Mail sent",
        success: true,
      });
    }
    return res.status(200).json({
      message: "user not found",
      success: false,
    });

  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function sendPhoneMailController(req, res) {
  const phone = req.params.phone;
  try {
    const findUser = await User.findOne({ phone: phone });
    if (findUser) {
      const token = await jwt.sign({ user: findUser._id }, process.env.JWT_SECRET, { expiresIn: '1h' })
      const subject = 'Reset Your Password – Link Expires in 1 Hour ⏱️'
      const message = `Hi ${findUser?.nickName},
        We received a request to reset your password. Click the button below to create a new one:
        🔗 ${process.env.BASE_URL}/forgot-password/${token}
        This link will expire in 1 hour for your security. If the link expires, you’ll need to request a new password reset.
        If you didn’t request a password reset, you can safely ignore this email – your account is secure 🔒.
        Thanks,
        Binary Trading Team`
      // await allInOne(email, subject, message)
      return res.status(200).json({
        message: "Otp sent",
        success: true,
      });
    }
    return res.status(200).json({
      message: "user not found",
      success: false,
    });

  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function loginUserController(req, res) {
  const { email, password, ipAddress } = req.body;
  try {
    const [findUser, setting] = await Promise.all([
      User.findOne({ email }),
      UserSetting.findOne({ email }) // or userId after fetch
    ]);
    if (!findUser) {
      return res.status(200).json({ message: "User not found", success: false });
    }
    const isPassword = await bcrypt.compare(password, findUser.password);
    if (!isPassword) {
      return res.status(200).json({ message: "Invalid email or password", success: false });
    }
    if (findUser.status !== 'active') {
      return res.status(200).json({ message: `Your account is ${findUser.status}. Please contact support.`, success: false });
    }
    const token = jwt.sign(
      { id: findUser._id },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );
    await LoginUser.create({ userId: findUser._id, ipAddress })
    let codeRequire = false;
    if (setting && setting.enterToPlatform) {
      const code = generateOTP()
      if (code) {
        await Code.create({ userId: findUser._id, code })
      }
      const message = `
      Hi ${findUser.nickName},

Your One-Time Password (OTP) for verification is:

🔢 OTP: ${code}

Please enter this code in the app/website to complete your verification.  
This OTP is valid for 10 minutes.

If you didn’t request this code, please ignore this email.

Thanks,  
Unicorn Options Team `
      allInOne(findUser.email, 'You OTP for unicorn options', message)
      codeRequire = true
    }
    if (codeRequire) {
      return res.status(200).json({
        message: "Login success",
        userId: findUser._id,
        codeRequire,
        success: true,
      });
    } else {

      return res.status(200).json({
        message: "Login success",
        token,
        userId: findUser._id,
        user: findUser,
        success: true,
      });
    }
  } catch (error) {
    console.log(error)
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function forgotPasswordController(req, res) {
  const userId = req.user.id
  const { newPassword } = req.body;
  try {
    const findUser = await User.findById(userId)
    if (!findUser) {
      return res.status(200).json({ message: "user not found", success: false })
    }
    const hashPassword = await bcrypt.hash(newPassword, 10)
    const updatePassword = await User.findByIdAndUpdate(userId, { password: hashPassword }, { new: true });
    if (updatePassword) {
      return res.status(200).json({
        message: "password change success",
        success: true,
      });
    }
    return res.status(200).json({
      message: "password not change ",
      success: false,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function changePasswordController(req, res) {
  const { oldPassword, newPassword } = req.body;
  const userId = req.user.id
  try {
    const findUser = await User.findById(userId)
    if (!findUser) {
      return res.status(200).json({ message: "user not found", success: false })
    }
    const isMatch = await bcrypt.compare(oldPassword, findUser.password);
    if (!isMatch) {
      return res.status(200).json({ message: "password not match", success: false })
    }
    const hashPassword = await bcrypt.hash(newPassword, 10)
    const updatePassword = await User.findByIdAndUpdate(userId, { password: hashPassword }, { new: true });
    if (updatePassword) {
      return res.status(200).json({
        message: "password change success",
        success: true,
      });
    }
    return res.status(200).json({
      message: "password not change",
      success: false,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
async function verifyCodeController(req, res) {
  const { userId, code } = req.body
  try {
    const isUser = await User.findById(userId)
    if (!isUser) {
      return res.status(200).json({ message: 'user not found', success: false })
    }
    const getCode = await Code.findOne({ userId }).sort({ createdAt: -1 })
    if(getCode && getCode.code === code && getCode.createdAt.getTime() < Date.now() - 10 * 60 * 1000){
      await getCode.deleteOne()
      return res.status(200).json({ message: 'code expired', success: false })
    }
    if (getCode && getCode.code === code) {
      await getCode.deleteOne()
      const token = jwt.sign(
        { id: isUser._id },
        process.env.JWT_SECRET,
        { expiresIn: "30d" }
      );
      return res.status(200).json({ message: 'code verify', token, user: isUser, success: true })
    }
    return res.status(200).json({ message: 'code not verify', success: false })
  } catch (error) {
    return res.status(200).json({ message: error.message, success: false })
  }
}
async function deleteUserController(req, res) {
  const userId = req.user.id
  try {
    const findUser = await User.findById(userId)
    if (!findUser) {
      return res.status(200).json({ message: "user not found", success: false })
    }
    if (findUser.photo && fs.existsSync(findUser.photo)) {
      fs.unlinkSync(findUser.photo);
    }
    const userRequests = await Request.find({ userId });
    for (const request of userRequests) {
      if (request.attachment && fs.existsSync(request.attachment)) {
        fs.unlinkSync(request.attachment);
      }
    }
    if (fs.existsSync(findUser.photo)) {
      fs.unlinkSync(findUser.photo)
    }
    await Deposit.deleteMany({ userId })
    await ApplyMarket.deleteMany({ userId })
    await Withdraw.deleteMany({ userId })
    await ReadNotification.deleteMany({ userId })
    await Kyc.findOneAndDelete({ userId })
    await Request.deleteMany({ userId })
    await JoinTrade.deleteMany({ userId })
    await JoinTournament.deleteMany({ userId })
    await UserSetting.findOneAndDelete({ userId })
    await LoginUser.deleteMany({ userId })
    await User.findByIdAndDelete(userId)
    await AuditLog.create({ title: "User deleted", description: `${findUser.nickName} user deleted`, action: 'Delete' })
    return res.status(200).json({ message: "user deleted ", success: true });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Server error", error: error.message, success: false });
  }
}
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export {
  signUpUserController, verifySignUpMailController, loginUserController, passwordMailController, codeMailController,
  changePasswordController, forgotPasswordController, deleteUserController, adminUserSignUpController, verifyCodeController,
  sendPhoneMailController
}