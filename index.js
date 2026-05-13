import express from 'express';
import dotenv from 'dotenv'
import cors from 'cors';
import connectToDb from './config/dbConfig.js';
import { authUser } from './routes/userAuth.js';
import { userData } from './routes/user.js';
import path from "path";
import { fileURLToPath } from "url";
import { faq, level, withdrawTerms } from './routes/admin/tradingPanel.js';
import { market, tournament } from './routes/admin/tradingData.js';
import { admin, adminAction } from './routes/admin/admin.js';
import setupSocket from './routes/socket.js';
import { frontEndData } from './routes/admin/frontEnd.js';
import http from 'http';
import fs from 'fs';
import { trade } from './routes/trade.js';
import { Server } from 'socket.io'
import setUpPassport, { setUpFacebookPassport } from './config/passportConfig.js';
import passport from 'passport';
import session from "express-session";
import jwt from 'jsonwebtoken';
import './routes/resultCron.js'
import './routes/tournamentCron.js'
import razorPayRouter from './routes/payment.js';
import Chat from './models/Chat.js';
import rateLimit from 'express-rate-limit';
// let credentials = {
//   key: fs.readFileSync('/www/wwwroot/tradingapi.divanex.in/ssl/privkey.pem', 'utf8'),
//   cert: fs.readFileSync('/www/wwwroot/tradingapi.divanex.in/ssl/fullchain.pem', 'utf8')
// };
// let credentials = {
//   key: fs.readFileSync('./ssl/privkey.pem', 'utf8'),
//   cert: fs.readFileSync('./ssl/fullchain.pem', 'utf8')
// };


dotenv.config()
const app = express()
app.use(express.json())
app.use(cors())
await connectToDb().then(async () => {
   await setUpPassport();
   await setUpFacebookPassport();
});
app.set('trust proxy', 1);
const server=http.createServer(app)
// const server = http.createServer(credentials,app); // ⬅️ Create HTTP server
export const io = new Server(server, {
  cors: { origin: '*' }
});
const onlineUsers = new Map()

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  socket.on("register", ({ userId, role }) => {
    socket.userId = userId;
    socket.role = role;

    if (role === "user") {
      socket.join(userId); 
      onlineUsers.set(userId, socket.id);

      // Notify admin user online
      io.to("admin-room").emit("user-online", userId);
    }

    if (role === "admin") {
      socket.join("admin-room");
    }
  });

  // ================= USER MESSAGE =================
  socket.on("user-message", async ({ message }) => {
    console.log("socket",socket.role,socket.userId)
    if (socket.role !== "user") return;

    const newMessage = await Chat.create({
      userId: socket.userId,
      sender: "user",
      message,
      createdAt: new Date()
    });

    // Send to admin
    io.to("admin-room").emit("receive-message", {
      _id: newMessage._id,
      userId: socket.userId,
      message,
      sender: "user",
      createdAt: newMessage.createdAt
    });
  });

  // ================= ADMIN MESSAGE =================
  socket.on("admin-message", async ({ userId, message }) => {
    if (socket.role !== "admin") return;
    const newMessage = await Chat.create({
      userId,
      sender: "admin",
      message,
      createdAt: new Date()
    });
    // Send to specific user room
    io.to(userId).emit("receive-message", {
      _id: newMessage._id,
      message,
      sender: "admin",
      createdAt: newMessage.createdAt
    });

    // Also update admin panel (optional)
    io.to("admin-room").emit("admin-message-sent", {
      userId,
      message,
      sender: "admin",
      createdAt: newMessage.createdAt
    });
  });

  // ================= DISCONNECT =================
  socket.on("disconnect", () => {
    if (socket.role === "user") {
      onlineUsers.delete(socket.userId);
      io.to("admin-room").emit("user-offline", socket.userId);
    }
  });
});

// Pass `io` to your socket file
setupSocket(io);

app.use(rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 300,            // 300 requests/min
  standardHeaders: true,
  legacyHeaders: false,
}));
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  }))
app.use(passport.initialize());
app.use(passport.session());
// await setUpPassport()
// await setUpFacebookPassport()
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

//      User Authentication
app.use('/', authUser)
app.use('/', userData)
app.get(
  "/auth/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    prompt: "select_account consent",
  })
);

// Handle callback after Google authentication
app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${process.env.CLIENT_URL}login`,
    session: true,
  }),
  (req, res) => {
    const user = req.user;
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "30d",
    });
    const redirectPath = `trade?user=${user._id}&token=${token}`;
    res.redirect(`${process.env.CLIENT_URL}${redirectPath}`);
  }
);
// Start Facebook login
app.get('/auth/facebook', passport.authenticate('facebook', { scope: ['email'] }));
app.get('/auth/facebook/callback',
  passport.authenticate('facebook', {
    failureRedirect: `${process.env.CLIENT_URL}login`,
    session: true,
  }),
  (req, res) => {
    const user = req.user;

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: '1d',
    });

    // Send token and userId via query params
    res.redirect(`${process.env.CLIENT_URL}trade?user=${user._id}&token=${token}`);
  }
);


//      Trading Panel
app.use('/', faq)
app.use('/', tournament)
app.use('/', market)
app.use('/', level)
app.use('/', withdrawTerms)
app.use('/payment',razorPayRouter)


//      Admin
app.use('/', adminAction)
app.use('/', admin)

//      Frontend
app.use('/', frontEndData)

//      Trade Data
app.use('/', trade)



server.listen(process.env.PORT, () => {
  console.log("server started at port ", process.env.PORT);
});

// app.listen(process.env.PORT,()=>{
//     console.log("server start at port ",process.env.PORT)
// })