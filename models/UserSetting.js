import mongoose, { Schema } from "mongoose";

const settingSchema = new Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
        required: true
    },
    withdrawFund: {
        type: Boolean,
        default: false
    },
    enterToPlatform: {
        type: Boolean,
        default: false
    },
    timezone: {
        type: String,
    },
    language: {
        type: String,
        default: 'english',
    },
}, { timestamps: true });

const UserSetting = mongoose.model('user-setting', settingSchema);
export default UserSetting;
