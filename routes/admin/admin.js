import express from 'express'
import { verify } from '../../middleware/verify.js'
import incomeReportController, {
  actionDepositController,
  addOrUpatePaymentInfo,
  adminDashboardController, adminLoginController, adminProfileController, chatFileController, createNotificationController, createPromoController, deleteContactQueryController, deleteNotificationController, deletePromoController,
  deleteStaffData,
  getAdminProfileController, getAllKycController, getAllLiveTradeController, getAllNotificationController, getAllOrderController, getAllPromoCodeController, getAllStaffData, getAllTradeController, getAllUserController, getAllUserRequestController, getAuditLogController, getChatsByUser, getContactQueryController, getConversations, getPanelSetting, getRequestActionController, getTransactionController, getUserDataController, getUserLogController,
  getWebsiteSettingController, getWithdrawController, kycActionController, saveStaffData, updateNotificationController, updatePromoController, updateStaffData, updateUserController, userActionController, walletActionController, websiteSettingController, withdrawStatusController
} from '../../controller/adminController.js'
import { adminUserSignUpController, deleteUserController } from '../../controller/user/loginSignUpController.js'
import { userPhoto } from '../../middleware/userPhoto.js'
import frontend from '../../middleware/frontEnd.js'
import checkPermission from '../../middleware/checkPermission.js'
import upload from '../../middleware/upload.js'

const adminAction = express.Router()
adminAction.put('/withdraw-action', verify, checkPermission("withdrawStatus"), withdrawStatusController)
adminAction.post('/wallet-action', verify, walletActionController)
adminAction.post('/kyc-action', verify, checkPermission("kycStatus"), kycActionController)
adminAction.post('/user-action', verify, userActionController)
adminAction.delete('/admin/delete-user/:id', verify, checkPermission("deleteUser"), deleteUserController)
adminAction.put('/admin/update-user-data', verify, checkPermission("editUser"), userPhoto, updateUserController)
const admin = express.Router()
admin.post('/admin-login', adminLoginController)
admin.post('/admin-profile', verify, userPhoto, adminProfileController)
admin.get('/get-admin-profile', verify, getAdminProfileController)
admin.get('/get-users', verify, getAllUserController)
admin.get('/admin/get-user-data/:id', verify, getUserDataController)
admin.get('/get-kyc', verify, getAllKycController)
admin.get('/get-user-log', verify, getUserLogController)
admin.get('/get-transaction', verify, getTransactionController)
admin.get('/get-withdraw', verify, getWithdrawController)
admin.get('/get-all-trade', verify, getAllTradeController)
admin.get('/get-all-order', verify, getAllOrderController)
admin.get('/get-live-trade', verify, getAllLiveTradeController)
admin.post('/deposit-amount-action', verify, checkPermission('depositAmount'), actionDepositController)
admin.post('/create-user', verify, checkPermission('createUser'), userPhoto, adminUserSignUpController)
admin.get('/admin-dashboard', verify, adminDashboardController)
admin.get('/contact-query', verify, getContactQueryController)
admin.get('/audit-log', verify, getAuditLogController)
admin.get('/get-income-report', verify, incomeReportController)
admin.get('/get-all-user-request', verify, getAllUserRequestController)
admin.get('/get-user-panel-setting', getPanelSetting)

admin.post('/request-action', verify, getRequestActionController)
admin.delete('/delete-contact-query/:id', verify, deleteContactQueryController)

admin.post('/create-promo', verify, checkPermission("addPromo"), createPromoController)
admin.get('/get-promo', getAllPromoCodeController)
admin.put('/update-promo', verify, checkPermission("editPromo"), updatePromoController)
admin.delete('/delete-promo/:id', verify, checkPermission("deletePromo"), deletePromoController)

admin.post('/create-notification', verify, checkPermission("addNotification"), frontend.fields([
  { name: 'photo', maxCount: 1 },]), createNotificationController)
admin.get('/get-notification', getAllNotificationController)
admin.put('/update-notification', verify, checkPermission("editNotification"), frontend.fields([
  { name: 'photo', maxCount: 1 },]), updateNotificationController)
admin.delete('/delete-notification/:id', verify, checkPermission("deleteNotification"), deleteNotificationController)

admin.post('/website-setting', verify, checkPermission("frontendData"), websiteSettingController)
admin.get('/get-website-setting', getWebsiteSettingController)

admin.post('/add-staff', verify, checkPermission("addStaff"), saveStaffData)
admin.get('/get-staff', verify, getAllStaffData)
admin.put('/update-staff', verify, checkPermission("editStaff"), updateStaffData)
admin.delete('/delete-staff/:id', verify, checkPermission("deleteStaff"), deleteStaffData)

admin.get('/conversation', verify, getConversations)
admin.get('/chats/:userId', verify, getChatsByUser)
admin.get('/chats/:userId', verify, getChatsByUser)
admin.post('/upload-chat-file', upload.single("file"), chatFileController)
admin.post('/payment-info', frontend.any(), addOrUpatePaymentInfo)
export { adminAction, admin }
