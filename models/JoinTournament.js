import mongoose, { Schema } from "mongoose";

const joinTournamentSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',index:true,
        required: true
    },
    tournamentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'tournament',
    },
    tournamentWallet: {
        type: Number,
        default: 0,
        min: [0, "Amount cannot be negative"],
    },
    rank: Number, // Will be calculated later
    prize: Number,
    status: {
        type: String,
        enum: ['pending', 'win', 'loss'],
        default: 'pending'
    }
}, { timestamps: true });

const JoinTournament = mongoose.model('join-tournament', joinTournamentSchema);
export default JoinTournament;
