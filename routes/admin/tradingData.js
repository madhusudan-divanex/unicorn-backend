import express from 'express'
import { verify } from '../../middleware/verify.js'
import { addMarketController, addTournamentController, applyMarketController, deleteMarketController, deleteTournamentController, getCompletedTournamentController, getMarketController, getMarketDataController, getTournamentController, getTournamentDataController, updateMarketController, updateTournamentController } from '../../controller/tradingDataController.js'
import frontend from '../../middleware/frontEnd.js'

const tournament=express.Router()
tournament.post('/add-tournament',verify,addTournamentController)
tournament.get('/get-tournament',getTournamentController)
tournament.get('/get-completed-tournament',getCompletedTournamentController)
tournament.get('/get-tournament-data/:id',getTournamentDataController)
tournament.put('/update-tournament',verify,updateTournamentController)
tournament.delete('/delete-tournament/:id',verify,deleteTournamentController)

const market=express.Router()
market.post('/add-market',verify, frontend.fields([
  { name: 'photo', maxCount: 1 },]), addMarketController)
market.get('/get-market',getMarketController)
market.post('/apply-market-code',applyMarketController)
market.get('/get-market-data/:id',getMarketDataController)
market.put('/update-market',verify, frontend.fields([
  { name: 'photo', maxCount: 1 },]), updateMarketController)
market.delete('/delete-market/:id',verify,deleteMarketController)

export {tournament,market}