import mongoose, { Schema } from "mongoose";

const generalSchema = new Schema({
    orgName: {
        type: String,
        required: true
    },
    orgDesc: {
        type: String,
        required: true
    },
    hindiOrgName: {
        type: String,
        required: true
    },
    hindiOrgDesc: {
        type: String,
        required: true
    },
    contactInfo: {
        contactHeading: String,
        contactDescription: String,
        hindiContactHeading: String,
        hindiContactDescription: String,
        phoneNumber: Number,
        email: String,
        address: String,
    },
    socialNetwork: {
        instagram: String,
        facebook: String,
        twitter: String,
        socialHeading: String,
        hindiSocialHeading: String
    },
    testimonial: {
        heading: String,
        subHeading: String,
        hindiHeading: String,
        hindiSubHeading: String
    },
    reviewImg: String,
    faqImg: String,
    featureImg: String,
    contactImg: String,
    copyright: String,
    hindiCopyright: String,
    faqDesc: String,
    hindiFaqDesc: String,
    reviewDesc: String,
    featureSubHeading: String,
    hindiReviewDesc: String,
    hindiFeatureSubHeading: String,
    footerHeading: String,
    footerHindiHeading: String,
    footerSubHeading: String,
    footerSubHindiHeading: String,
    statusCounter: [
        {
            statusValue: {
                type: String,
            },
            statusName: {
                type: String,
            },
        },
    ],
    aboutPageHeading: String,
    aboutPageSubHeading: String,
    aboutPageHindiHeading: String,
    aboutPageHindiSubHeading: String,
    blogPageHeading: String,
    blogPageSubHeading: String,
    blogPageHindiHeading: String,
    blogPageHindiSubHeading: String,
    featureHeading: String,
    featureHindiHeading: String,
}, { timestamps: true })

const General = mongoose.model('general', generalSchema)

export default General