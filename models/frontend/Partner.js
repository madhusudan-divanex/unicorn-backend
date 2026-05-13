import mongoose, { Schema } from "mongoose";

const partnerSchema = new Schema({
    header: {
        image: {
            type: String,
            required: true,
        },
        heading: {
            type: String,
            required: true,
        },
        hindiHeading: {
            type: String,
            required: true,
        },
    },

    featureHeading: {
        type: String,
        required: true
    },
    featureDesc: {
        type: String,
        required: true
    },

    testimonialHeading: {
        type: String,
        required: true
    },
    testimonialSubHeading: {
        type: String,
        required: true
    },
    weHeading: {
        type: String,
        required: true
    },
    hindiHowWorksHeading: {
        type: String,
        required: true
    },
    hindiFeatureHeading: {
        type: String,
        required: true
    },
    hindiFeatureDesc: {
        type: String,
        required: true
    },

    hindiTestimonialHeading: {
        type: String,
        required: true
    },
    hindiTestimonialSubHeading: {
        type: String,
        required: true
    },
    hindiWeHeading: {
        type: String,
        required: true
    },
    hindiHowWorksHeading: {
        type: String,
        required: true
    },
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


}, { timestamps: true });

const Partner = mongoose.model('partner', partnerSchema);

export default Partner;
