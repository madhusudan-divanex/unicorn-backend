import express from 'express'
import { verify } from '../../middleware/verify.js'
import { addFaqController, addLevelController, addWithdrawTermController, deleteFaqController, deleteLevelController, getFaqController, getFaqDataController, getLevelController, getLevelDataController, getLevelWithUsersController, getWithdrawTermController, updateFaqController, updateLevelController } from '../../controller/tradingPanelController.js'
import frontend from '../../middleware/frontEnd.js'
import checkPermission from '../../middleware/checkPermission.js'

const faq=express.Router()
faq.post('/add-faq',verify,checkPermission("frontendData"),frontend.fields([
  { name: 'image', maxCount: 1 },
]),addFaqController)
faq.get('/get-faq',getFaqController)
faq.get('/get-faq-data/:id',getFaqDataController)
faq.put('/update-faq',verify,checkPermission("frontendData"),frontend.fields([
  { name: 'image', maxCount: 1 },
]),updateFaqController)
faq.delete('/delete-faq/:id',verify,checkPermission("frontendData"),deleteFaqController)

const level=express.Router()
level.post('/add-level',verify,checkPermission("addPlan"),addLevelController)
level.get('/get-level',getLevelController)
level.get('/get-users-level',verify,getLevelWithUsersController)
level.get('/get-level-data/:id',getLevelDataController)
level.put('/update-level',verify,checkPermission("editPlan"),updateLevelController)
level.delete('/delete-level/:id',verify,checkPermission("deletePlan"),deleteLevelController)

const withdrawTerms=express.Router()
withdrawTerms.post('/add-withdraw-term',verify,checkPermission("withdrawTerm"),addWithdrawTermController)
withdrawTerms.get('/get-withdraw-term',getWithdrawTermController)

export {faq,level,withdrawTerms}