import mongoose, { Schema } from "mongoose";

const tournamentSchema = new Schema({
    // numberOfRebuys: {
    //     type: Number,
    //     default: true
    // },
    duration: {
        type: Number,
        default: true
    },    
    // rebuyCost: {
    //     type: Number,
    //     default: true
    // },   
    entryFee: {
        type: Number,
        required: true
    },
    prizePool: {
        type: Number,
        required: true
    },
    prizePosition:[{
        rank:Number,
        prize:Number
    }],
    name: {
        type: String,
        default: true
    },
    description: {
        type: String,
        default: true
    },
    hindiName: {
        type: String,
        default: true
    },
    hindiDescription: {
        type: String,
        default: true
    },
    startTime: {
        type: Date,
        validate: {
            validator: function (value) {
                return value <= new Date();
            },
            message: "start time cannot be in the past",
        },
    },
    endTime: {
        type: Date,
        validate: {
            validator: function (value) {
                return value >= new Date();
            },
            message: "end time cannot be in the past",
        },
    },
    status:{
        type:String,
        enum:['pending','active','completed'],
        default:'pending'
    }
}, { timestamps: true });

const Tournament = mongoose.model('tournament', tournamentSchema);
export default Tournament;
