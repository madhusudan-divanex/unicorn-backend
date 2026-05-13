import express from 'express'
import { signUpUserController } from '../controller/user/loginSignUpController.js'
import { addUserKycController, addUserRequestController, affiliateDashboardData, affiliateWithdrawAmountController, cancelOrderController, depositAmountController, depositInitiateController, getAllUserKycController, getClaimMarketController, getCommissionListController, getDemoTradeController, getMyRefferalsController, getTradeDataController, getUserDataController, getUserKycController, getUserOrderController, getUserRequestController, getUserTradeController, getUserTransactionController, joinDemoTradeController, joinUserOrderController, joinUserTradeController, readNotificationController, setDemoBalance, top10Affiliates, updateUserController, updateUserSettingController, withdrawAmountController,getBidMarkders, saveFcmToken, getUserAllTransactionController, getUserController, depositByScreenshotController, getUserWithdrawController } from '../controller/user/userController.js'
import { verify } from '../middleware/verify.js'
import { userPhoto } from '../middleware/userPhoto.js'
import { getDepositPromoController, getUserNotificationController, getUserTournamentController, joinTournamentController } from '../controller/tradingDataController.js'
import upload from '../middleware/upload.js'


const userData=express.Router()
userData.get('/get-user/:id',verify,getUserController)
userData.get('/get-user-data/:id',verify,getUserDataController)
userData.put('/update-user-data',verify,userPhoto,updateUserController)
userData.put('/update-user-setting',verify,updateUserSettingController)
userData.post('/deposit-amount',verify,upload.single('screenShot'),depositByScreenshotController)
userData.post('/withdraw-amount',verify,withdrawAmountController)
userData.post('/affiliate/withdraw-amount',verify,affiliateWithdrawAmountController)
userData.get('/get-user-request/:id',verify,getUserRequestController)
userData.post('/add-user-request',verify,userPhoto,addUserRequestController)
userData.post('/join-tournament',verify,joinTournamentController)
userData.get('/get-user-tournament/:id',verify,getUserTournamentController)
userData.get('/get-user-notification/:id',verify,getUserNotificationController)
userData.get('/get-deposit-promo/:id',verify,getDepositPromoController)
userData.get('/get-user-transaction/:id',verify,getUserTransactionController)
userData.get('/get-user-withdraw/:id',verify,getUserWithdrawController)
userData.post('/add-kyc',verify,userPhoto,addUserKycController)
userData.get('/my-transaction/:id',verify,getUserAllTransactionController)
userData.get('/get-user-kyc/:id',verify,getUserKycController)
userData.get('/get-all-kyc',verify,getAllUserKycController)
userData.get('/get-user-market/:id',verify,getClaimMarketController)
userData.post('/read-notification',verify,readNotificationController)
userData.post('/join-trade',verify,joinUserTradeController)
userData.get('/get-user-trades/:id',verify,getUserTradeController)
userData.post('/open-order',verify,joinUserOrderController)
userData.get('/get-user-orders/:id',verify,getUserOrderController)
userData.post('/close-order',verify,cancelOrderController)
userData.get('/get-trade-data/:id',verify,getTradeDataController)

userData.post('/join-demo-trade',joinDemoTradeController)
userData.get('/get-demo-trades/:id',getDemoTradeController)
userData.post('/set-demo-balance/:id',verify,setDemoBalance)
userData.get('/commision-list/:affiliateId',verify,getCommissionListController)
userData.get('/refferal-user/:referedBy',verify,getMyRefferalsController)
userData.get('/affiliate-dashboard/:id',verify,affiliateDashboardData)
userData.get('/top-affiliate',verify,top10Affiliates)
userData.get('/bid-markers/:userId/:pair',verify,getBidMarkders)
userData.post('/save-fcm-token',verify,saveFcmToken)
export {userData}