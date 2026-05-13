import nodemailer from "nodemailer";
import Admin from "../models/Admin.js";

const allInOne = async (email, subject, message) => {
  if (!email) {
    throw new Error("User email is required.");
  }
  const adminData=await Admin.findOne().sort({createdAt:-1})
  const transporter = nodemailer.createTransport({
    service: adminData.emailService || "gmail",
    secure: true,
    port: adminData.port ||  465,
    auth: {
      user: adminData.authEmail || process.env.EMAIL,
      pass: adminData.authPassword || process.env.PASSWORD
    },
    tls: {
    rejectUnauthorized: false, // ⚠️ This allows self-signed certs
  }
  });

  const mailOptions = {
    from:adminData.authEmail || process.env.EMAIL,
    to: email,
    subject,
    text: message
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent:", info.response);
    return "Email sent successfully!";
  } catch (error) {
    console.error("Error sending email:", error);
    throw new Error("Failed to send email");
  }
};

export { allInOne };
