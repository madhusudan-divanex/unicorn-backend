import express from 'express'
import { getAllMarketData, getLeaderBoardController, getLeaderBoardDataController, getMarketData, getStaticMarketData, pastTradeController, platFormStatus } from '../controller/tradeController.js'
import { authUser } from './userAuth.js'

const trade=express.Router()
trade.get('/history',pastTradeController)
trade.get('/all-pair',getMarketData)
trade.get('/get-leaderboard',getLeaderBoardController)
trade.get('/leaderboard-user-data/:id',getLeaderBoardDataController)
trade.get('/platform-status',authUser,platFormStatus)
export {trade}