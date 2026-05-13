import mongoose, { Schema } from "mongoose";
import { type } from "os";

const aboutUsSchema = new Schema({
    aboutHeading: {
        type: String,
        required: true
    },
    aboutDesc: {
        type: String,
        required: true
    },
    hindiAboutHeading: {
        type: String,
        required: true
    },
    hindiAboutDesc: {
        type: String,
        required: true
    },
    aboutPhoto: {
        type: String,
        required: true
    },
    aboutInfo: {
        image: String,
        heading: String,
        desc: String,
        hindiHeading: String,
        hindiDesc: String,
    },
    quoteHeading: String,
    platFormWorkHeading: String,
    modernPlatForm: String,
    hindiQuoteHeading: String,
    hindiPlatFormWorkHeading: String,
    hindiModernPlatForm: String,
    modernPeople: [{ hindi: String, english: String }],
    aboutSection: {
        photo: String,
        heading: String,
        hindiHeading: String
    },
    coreValueHeading: String,
    coreValueHindiHeading: String,

}, { timestamps: true })

const AboutUs = mongoose.model('aboutUs', aboutUsSchema)

export default AboutUs