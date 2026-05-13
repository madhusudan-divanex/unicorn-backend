import mongoose, { Schema } from "mongoose";

const faqSchema = new Schema({
    image:{
        type:String,
        required:true
    },
    type: {
        type: String,
        required: true
    },
    hindiType:{
        type:String,
        required:true
    },
    content: [{
        question: { type: String, required: true },
        hindiQuestion:{type:String,required:true} ,
        answer: { type: String, required: true },
        hindiAnswer: { type: String, required: true }
    }],

}, { timestamps: true });

const Faq = mongoose.model('faq', faqSchema);
export default Faq;
