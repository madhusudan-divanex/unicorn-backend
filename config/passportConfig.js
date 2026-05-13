
import passport from 'passport'
import dotenv from 'dotenv'
import bcrypt from "bcryptjs";
import { Strategy as FacebookStrategy } from 'passport-facebook';

import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import User from '../models/User.js';
import Level from '../models/Level.js';
import WebsiteSetting from '../models/WebsiteSetting.js';
dotenv.config();
export default async function setUpPassport() {
    const googleClientId = process.env.GOOGLE_CLIENT_ID
    const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET
    passport.serializeUser((user, done) => {
        done(null, user);
    });
    passport.deserializeUser((obj, done) => {
        done(null, obj);
    });
    passport.use(new GoogleStrategy({
        clientID: googleClientId,
        clientSecret: googleClientSecret,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
        passReqToCallback: true,
    }, async function (req, accessToken, refreshToken, profile, done) {
        try {
            // 🔁 Existing user logic...
            let existingUser = await User.findOne({ googleId: profile.id }) ||
                await User.findOne({ email: profile.emails[0].value });
            if (existingUser) {
                existingUser.step = 'home';
                return done(null, existingUser);
            }
            // 🔁 New User Signup
            const hashpassword = await bcrypt.hash('asfd5sf5648saf', 10);
            const levelData = await Level.findOne({ deposit: 0 })
            const websiteData = await WebsiteSetting.findOne()
            const newUser = new User({
                googleId: profile.id,
                lastName: profile.name.givenName || '',
                levelId: levelData._id || null,
                email: profile.emails[0].value,
                password: hashpassword,
                photo: profile.photos?.[0]?.value || '',
                currency: 'usd',
                demoAmount: websiteData?.demoAmount || 7000
            });
            await newUser.save();
            if (newUser) {
                const nickName = newUser._id.toString().slice(-8);
                await User.findByIdAndUpdate(newUser._id, { nickName: `#${nickName}` });
            }
            newUser.step = 'home';
            return done(null, newUser);
        } catch (err) {
            return done(err, null);
        }
    }));
}

export async function setUpFacebookPassport() {
    const facebookAppId = process.env.FACEBOOK_APP_ID;
    const facebookAppSecret = process.env.FACEBOOK_APP_SECRET;

    // Serialize user
    passport.serializeUser((user, done) => {
        done(null, user);
    });

    // Deserialize user
    passport.deserializeUser((obj, done) => {
        done(null, obj);
    });

    // Facebook strategy
    passport.use(new FacebookStrategy({
        clientID: facebookAppId,
        clientSecret: facebookAppSecret,
        callbackURL: process.env.FACEBOOK_CALLBACK_URL,
        profileFields: ['id', 'emails', 'name', 'photos'],
        passReqToCallback: true,
    },
        async function (req, accessToken, refreshToken, profile, done) {
            try {
                let existingUser = await User.findOne({ facebookId: profile.id }) ||
                    (profile.emails?.[0]?.value && await User.findOne({ email: profile.emails[0].value }));
                if (existingUser) {
                    existingUser.step = 'home';
                    return done(null, existingUser);
                }
                const hashpassword = await bcrypt.hash('asfd5sf5648saf', 10);
                const levelData = await Level.findOne({ deposit: 0 })
                const websiteData = await WebsiteSetting.findOne()
                const newUser = new User({
                    facebookId: profile.id,
                    lastName: profile.name.familyName || '',
                    levelId: levelData._id || null,
                    email: profile.emails?.[0]?.value || '',
                    photo: profile.photos?.[0]?.value || '',
                    password: hashpassword,
                    currency: 'usd',
                    demoAmount: websiteData?.demoAmount || 7000
                });
                await newUser.save();
                if (newUser) {
                    const nickName = newUser._id.toString().slice(-8);
                    await User.findByIdAndUpdate(newUser._id, { nickName: `#${nickName}` });
                }
                newUser.step = 'home';
                return done(null, newUser);
            } catch (err) {
                return done(err, null);
            }
        }));
}
