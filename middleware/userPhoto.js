import multer from "multer";
import path from "path";
import fs from "fs";

// Ensure upload directories exist
const blogDir = "uploads/userPhoto/";
const requestDir = "uploads/request/";
const kycDir = "uploads/kyc/";

if (!fs.existsSync(blogDir)) {
    fs.mkdirSync(blogDir, { recursive: true });
}
if (!fs.existsSync(requestDir)) {
    fs.mkdirSync(requestDir, { recursive: true });
}
if (!fs.existsSync(kycDir)) {
    fs.mkdirSync(kycDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (file.fieldname === "photo") {
            cb(null, blogDir); 
        } 
        else if (file.fieldname === "attachment") {
            cb(null, requestDir); 
        } 
        else if (file.fieldname === "adminPhoto") {
            cb(null, requestDir); 
        } 
        else if (file.fieldname === "document") {
            cb(null, kycDir); 
        } 
        else {
            cb(new Error("Invalid file field"), null);
        }
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
export const userPhoto = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, 
}).fields([
    {name:"photo",maxCount:1},
    {name:"adminPhoto",maxCount:1},
    {name:"attachment",maxCount:1},
    {name:"document",maxCount:1},
]); 