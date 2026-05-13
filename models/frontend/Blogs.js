import mongoose, { Schema } from "mongoose";

const cmsSchema = new Schema({

    image: {
        type: String,
        required: true
    },
    hindiHeading: {
        type: String,
        required: true
    },
    heading: {
        type: String,
        required: true
    },
    hindiSubHeading: {
        type: String,
        required: true
    },
    subHeading: {
        type: String,
        required: true
    },
    hindiContent: {
        type: String,
        required: true
    },
    content: {
        type: String,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    customId: String,
    totalViews: {
        type: Number,
        default: 0
    }


}, { timestamps: true })
cmsSchema.pre("save", async function (next) {
    if (this.customId) return next();

    try {
        while (true) {
            const id = Math.floor(100000 + Math.random() * 900000).toString();
            const exists = await this.constructor.findOne({ customId: id });
            if (!exists) {
                this.customId = id;
                break;
            }
        }
        next();
    } catch (err) {
        next(err);
    }
});

const Blog = mongoose.model('Blog', cmsSchema)
export default Blog;