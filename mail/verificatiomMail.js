import http from "http"
import nodemailer from "nodemailer";
import Admin from "../models/Admin.js";


const verificationMail = async (email) => {
    const receiver = email
    if (!receiver) {
        return "User not found"
    }
    const adminData = await Admin.findOne().sort({ createdAt: -1 })

    const transporter = nodemailer.createTransport({
        service: adminData.emailService || "gmail",
        secure: true,
        port: adminData.port || 465,
        auth: {
            user: adminData.authEmail || process.env.EMAIL,
            pass: adminData.authPassword || process.env.PASSWORD
        },
        tls: {
            rejectUnauthorized: false, 
        }
    });

    const mailOptions = {
        from: adminData.authEmail || process.env.EMAIL,
        to: email,
        subject: "You Make Signup On Trading ",
        text: `Hello, this is a verification code for your Trading account. Please click the link to verify your email address:
        
        ${process.env.BASE_URL}/verify/${email}`
    }
    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            return "Failed to send email"
        }
        return "Email sent successfully!"
    });
};


export { verificationMail }