import User from '../models/user.js';
import bcrypt from 'bcrypt';
import jwd from 'jsonwebtoken';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { OAuth2Client } from 'google-auth-library';
import { sendAppEmail } from '../utils/email.js';
import { EMAIL_PATTERN, normalizeEmail, isValidTelephone, isStrongPassword } from '../utils/validation.js';
dotenv.config();

const GOOGLE_CLIENT_ID = "461212012381-7akjh2vhec7empidcdju828o0s0lsbpi.apps.googleusercontent.com";

function generateOtp() {
    return crypto.randomInt(100000, 1000000).toString();
}

async function findRequestUser(req) {
    if (req.user?.id) return User.findById(req.user.id);
    if (req.user?.email) return User.findOne({email: req.user.email});
    return null;
}

function publicProfile(user) {
    return {
        id: user._id,
        email: user.email,
        firstname: user.firstname,
        lastname: user.lastname,
        telephone: user.telephone,
        image: user.image && user.image !== "/default-profile.png" ? user.image : "",
        isEmailVerified: user.isEmailVerified,
        isAdmin: user.isAdmin,
    };
}

function createAccessToken(user) {
    return jwd.sign(
        {
            id: user._id.toString(),
            email: user.email,
            isAdmin: user.isAdmin,
            tokenVersion: user.tokenVersion || 0,
            type: "access",
        },
        process.env.JWT_SECRET,
        { expiresIn: "15m" }
    );
}

function createRefreshToken(user) {
    return jwd.sign(
        {
            id: user._id.toString(),
            tokenVersion: user.tokenVersion || 0,
            type: "refresh",
        },
        process.env.JWT_SECRET,
        { expiresIn: "30d" }
    );
}

export async function refreshSession(req, res) {
    const refreshToken = req.body?.refreshToken;
    if (!refreshToken) {
        res.status(401).json({ message: "Refresh token is required" });
        return;
    }

    try {
        const payload = jwd.verify(refreshToken, process.env.JWT_SECRET);
        if (payload.type !== "refresh") {
            res.status(401).json({ message: "Invalid refresh token" });
            return;
        }
        const user = await User.findById(payload.id);
        if (!user || user.isBlocked || (payload.tokenVersion || 0) !== (user.tokenVersion || 0)) {
            res.status(401).json({ message: "Session is no longer valid" });
            return;
        }
        res.json({
            token: createAccessToken(user),
            refreshToken: createRefreshToken(user),
            user: publicProfile(user),
        });
    } catch {
        res.status(401).json({ message: "Refresh token expired or invalid" });
    }
}

export async function logout(req, res) {
    const user = await findRequestUser(req);
    if (!user) {
        res.status(404).json({ message: "User not found" });
        return;
    }
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    res.json({ message: "Logged out successfully" });
}

export async function createUser(req,res){

    try{
        const email = normalizeEmail(req.body.email);
        const firstname = String(req.body.firstname || "").trim();
        const lastname = String(req.body.lastname || "").trim();
        const telephone = String(req.body.telephone || "").trim();
        const password = req.body.password;
        const {image} = req.body;

        if (!email || !firstname || !lastname || !telephone || !password) {
            res.status(400).json({message: "Email, first name, last name, telephone and password are required"});
            return;
        }
        if (!EMAIL_PATTERN.test(email)) {
            res.status(400).json({message: "A valid email address is required"});
            return;
        }
        if (!isValidTelephone(telephone)) {
            res.status(400).json({message: "Telephone must contain 7 to 15 digits"});
            return;
        }
        if (!isStrongPassword(password)) {
            res.status(400).json({message: "Password must be at least 8 characters and include uppercase, lowercase and a number"});
            return;
        }

        const user = await User.findOne({email});

        if(user != null){
            res.status(409).json({message : "User already exists"});
            return;
        }
        // Hash the password before saving it to the database
        const PWhash = await bcrypt.hash(password, 10);


        const newUser = new User({
            email,
            firstname,
            lastname,
            telephone,
            password : PWhash,
            isEmailVerified : false,
            image: image || "/default-profile.png",
        })

        const otp = generateOtp();
        newUser.emailVerificationOtpHash = await bcrypt.hash(otp, 10);
        newUser.emailVerificationOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await newUser.save();
        try {
            await sendAppEmail({
                to: newUser.email,
                subject: "Your i-Computer email verification code",
                html: `
                    <h2>Welcome ${newUser.firstname}</h2>
                    <p>Your email verification code is:</p>
                    <h1>${otp}</h1>
                    <p>This code expires in 10 minutes.</p>
                `,
            });
        } catch (emailError) {
            console.error("Signup email failed", {
                code: emailError.code,
                command: emailError.command,
                responseCode: emailError.responseCode,
                message: emailError.message,
            });
            await User.deleteOne({_id: newUser._id});
            throw emailError;
        }

        res.status(202).json({
            message : `Sign-up received. Enter the 6-digit code sent to ${newUser.email}.`,
            isEmailVerified : newUser.isEmailVerified,
            verificationRequired : true,
            email: newUser.email,
        });


    }catch(err){
        console.error("Create user failed", {
            code: err.code,
            message: err.message,
        });
        res.status(500).json({message : err.message || "Unable to create account"})
    }
}

export async function getUsers(req,res){
    if (!req.user) {
        res.status(401).json({message: "Unauthorized"});
        return;
    }
    if (!req.user.isAdmin) {
        res.status(403).json({message: "Only admin can view users"});
        return;
    }
    try {
        const users = await User.find({}, {
            password: 0,
        }).sort({createdAt: -1});
        res.json(users);
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function updateUser(req,res){
    if (!req.user) {
        res.status(401).json({message: "Unauthorized"});
        return;
    }
    if (!req.user.isAdmin) {
        res.status(403).json({message: "Only admin can update users"});
        return;
    }

    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            res.status(404).json({message: "User not found"});
            return;
        }

        const {firstname, lastname, email, telephone, isAdmin, isEmailVerified} = req.body;
        if (email != null) {
            const normalizedEmail = normalizeEmail(email);
            if (!normalizedEmail) {
                res.status(400).json({message: "Email is required"});
                return;
            }
            if (!EMAIL_PATTERN.test(normalizedEmail)) {
                res.status(400).json({message: "A valid email address is required"});
                return;
            }
            const existingUser = await User.findOne({email: normalizedEmail, _id: {$ne: user._id}});
            if (existingUser) {
                res.status(409).json({message: "Email is already in use"});
                return;
            }
            user.email = normalizedEmail;
        }
        if (firstname != null) {
            const value = String(firstname).trim();
            if (!value) return res.status(400).json({message: "First name is required"});
            user.firstname = value;
        }
        if (lastname != null) {
            const value = String(lastname).trim();
            if (!value) return res.status(400).json({message: "Last name is required"});
            user.lastname = value;
        }
        if (telephone != null) {
            const value = String(telephone).trim();
            if (!isValidTelephone(value)) return res.status(400).json({message: "Telephone must contain 7 to 15 digits"});
            user.telephone = value;
        }
        if (isAdmin != null && Boolean(isAdmin) !== Boolean(user.isAdmin) &&
            String(req.user.id) === String(req.params.id)) {
            res.status(400).json({message: "You cannot change your own role"});
            return;
        }
        if (isAdmin != null) user.isAdmin = Boolean(isAdmin);
        if (isEmailVerified != null) user.isEmailVerified = Boolean(isEmailVerified);

        await user.save();
        const safeUser = user.toObject();
        delete safeUser.password;
        res.json({message: "User updated successfully", user: safeUser});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function deleteUser(req,res){
    if (!req.user) {
        res.status(401).json({message: "Unauthorized"});
        return;
    }
    if (!req.user.isAdmin) {
        res.status(403).json({message: "Only admin can delete users"});
        return;
    }
    if (req.user.id === req.params.id) {
        res.status(400).json({message: "You cannot delete your own account"});
        return;
    }

    try {
        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            res.status(404).json({message: "User not found"});
            return;
        }
        res.json({message: "User deleted successfully"});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function setUserBlocked(req,res){
    if (!req.user) {
        res.status(401).json({message: "Unauthorized"});
        return;
    }
    if (!req.user.isAdmin) {
        res.status(403).json({message: "Only admin can block users"});
        return;
    }
    if (req.user.id === req.params.id) {
        res.status(400).json({message: "You cannot block or unblock your own account"});
        return;
    }

    try {
        const user = await User.findById(req.params.id);
        if (!user) {
            res.status(404).json({message: "User not found"});
            return;
        }
        user.isBlocked = req.body.isBlocked === true;
        await user.save();
        const safeUser = user.toObject();
        delete safeUser.password;
        res.json({message: user.isBlocked ? "User blocked successfully" : "User unblocked successfully", user: safeUser});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function verifyEmail(req,res){
    try {
        const email = normalizeEmail(req.body.email);
        const {otp} = req.body;
        if (!email || !/^\d{6}$/.test(otp || "")) {
            res.status(400).json({message: "Email and a 6-digit OTP are required"});
            return;
        }

        const user = await User.findOne({email});
        if (user == null) {
            res.status(404).json({message: "User not found"});
            return;
        }

        if (!user.emailVerificationOtpHash || !user.emailVerificationOtpExpiresAt ||
            user.emailVerificationOtpExpiresAt.getTime() < Date.now()) {
            res.status(400).json({message: "OTP expired. Please sign up again."});
            return;
        }

        const isValidOtp = await bcrypt.compare(otp, user.emailVerificationOtpHash);
        if (!isValidOtp) {
            res.status(401).json({message: "Invalid OTP"});
            return;
        }

        user.isEmailVerified = true;
        user.emailVerificationOtpHash = undefined;
        user.emailVerificationOtpExpiresAt = undefined;
        await user.save();
        res.json({message: "Email verified successfully", isEmailVerified: true});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function resendEmailOtp(req,res){
    try {
        const email = normalizeEmail(req.body.email);
        if (!email) {
            res.status(400).json({message: "Email is required"});
            return;
        }

        const user = await User.findOne({email});
        if (user == null) {
            res.status(404).json({message: "User not found"});
            return;
        }
        if (user.isEmailVerified) {
            res.status(400).json({message: "Email is already verified"});
            return;
        }

        const otp = generateOtp();
        user.emailVerificationOtpHash = await bcrypt.hash(otp, 10);
        user.emailVerificationOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        await sendAppEmail({
            to: user.email,
            subject: "Your i-Computer email verification code",
            html: `<h2>Email verification</h2><h1>${otp}</h1><p>This code expires in 10 minutes.</p>`,
        });

        res.json({message: `A new 6-digit code was sent to ${user.email}.`});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function getProfile(req,res){
    const user = await findRequestUser(req);
    if (!user) {
        res.status(404).json({message: "User not found"});
        return;
    }
    res.json(publicProfile(user));
}

export async function updateProfile(req,res){
    const user = await findRequestUser(req);
    if (!user) {
        res.status(404).json({message: "User not found"});
        return;
    }

    const {firstname, lastname, telephone, image} = req.body;
    if (firstname != null) {
        const value = String(firstname).trim();
        if (!value) return res.status(400).json({message: "First name is required"});
        user.firstname = value;
    }
    if (lastname != null) {
        const value = String(lastname).trim();
        if (!value) return res.status(400).json({message: "Last name is required"});
        user.lastname = value;
    }
    if (telephone != null) {
        const value = String(telephone).trim();
        if (!isValidTelephone(value)) return res.status(400).json({message: "Telephone must contain 7 to 15 digits"});
        user.telephone = value;
    }
    if (image != null) user.image = image;
    await user.save();

    const token = createAccessToken(user);
    res.json({message: "Profile updated", user: publicProfile(user), token});
}

export async function requestEmailChange(req,res){
    const user = await findRequestUser(req);
    if (!user) {
        res.status(404).json({message: "User not found"});
        return;
    }

    const email = normalizeEmail(req.body.email);
    if (!email) {
        res.status(400).json({message: "New email is required"});
        return;
    }
    if (!EMAIL_PATTERN.test(email)) {
        res.status(400).json({message: "A valid email address is required"});
        return;
    }
    if (email.toLowerCase() === user.email.toLowerCase()) {
        res.status(400).json({message: "Enter a different email address"});
        return;
    }
    if (await User.findOne({email})) {
        res.status(409).json({message: "Email is already in use"});
        return;
    }

    const otp = generateOtp();
    user.pendingEmail = email;
    user.emailChangeOtpHash = await bcrypt.hash(otp, 10);
    user.emailChangeOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendAppEmail({
        to: email,
        subject: "Verify your new i-Computer email",
        html: `<h2>Email change verification</h2><h1>${otp}</h1><p>This code expires in 10 minutes.</p>`,
    });
    res.json({message: `A 6-digit code was sent to ${email}.`});
}

export async function verifyEmailChange(req,res){
    const user = await findRequestUser(req);
    if (!user) {
        res.status(404).json({message: "User not found"});
        return;
    }

    const {otp} = req.body;
    if (!/^\d{6}$/.test(otp || "") || !user.pendingEmail || !user.emailChangeOtpHash ||
        !user.emailChangeOtpExpiresAt || user.emailChangeOtpExpiresAt.getTime() < Date.now()) {
        res.status(400).json({message: "Valid OTP and pending email are required"});
        return;
    }
    if (!await bcrypt.compare(otp, user.emailChangeOtpHash)) {
        res.status(401).json({message: "Invalid OTP"});
        return;
    }
    if (await User.findOne({email: user.pendingEmail})) {
        res.status(409).json({message: "Email is already in use"});
        return;
    }

    user.email = user.pendingEmail;
    user.isEmailVerified = true;
    user.pendingEmail = undefined;
    user.emailChangeOtpHash = undefined;
    user.emailChangeOtpExpiresAt = undefined;
    await user.save();
    const token = createAccessToken(user);
    res.json({message: "Email changed and verified", user: publicProfile(user), token});
}

export async function requestPasswordChange(req,res){
    const user = await findRequestUser(req);
    if (!user) {
        res.status(404).json({message: "User not found"});
        return;
    }

    const {currentPassword, newPassword} = req.body;
    if (!currentPassword || !newPassword) {
        res.status(400).json({message: "Current and new passwords are required"});
        return;
    }
    if (!isStrongPassword(newPassword)) {
        res.status(400).json({message: "New password must be at least 8 characters and include uppercase, lowercase and a number"});
        return;
    }
    if (!user.password) {
        res.status(400).json({message: "Google sign-in accounts cannot change their password here"});
        return;
    }
    if (!await bcrypt.compare(currentPassword, user.password)) {
        res.status(401).json({message: "Current password is incorrect"});
        return;
    }
    const otp = generateOtp();
    user.pendingPasswordHash = await bcrypt.hash(newPassword, 10);
    user.passwordChangeOtpHash = await bcrypt.hash(otp, 10);
    user.passwordChangeOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    await sendAppEmail({
        to: user.email,
        subject: "Confirm your i-Computer password change",
        html: `<h2>Password change verification</h2><h1>${otp}</h1><p>This code expires in 10 minutes.</p>`,
    });
    res.json({message: `A 6-digit code was sent to ${user.email}.`});
}

export async function verifyPasswordChange(req,res){
    const user = await findRequestUser(req);
    if (!user) {
        res.status(404).json({message: "User not found"});
        return;
    }

    const {otp} = req.body;
    if (!/^\d{6}$/.test(otp || "") || !user.pendingPasswordHash || !user.passwordChangeOtpHash ||
        !user.passwordChangeOtpExpiresAt || user.passwordChangeOtpExpiresAt.getTime() < Date.now()) {
        res.status(400).json({message: "Valid OTP and pending password are required"});
        return;
    }
    if (!await bcrypt.compare(otp, user.passwordChangeOtpHash)) {
        res.status(401).json({message: "Invalid OTP"});
        return;
    }

    user.password = user.pendingPasswordHash;
    user.pendingPasswordHash = undefined;
    user.passwordChangeOtpHash = undefined;
    user.passwordChangeOtpExpiresAt = undefined;
    await user.save();
    res.json({message: "Password changed successfully"});
}

export async function loginUser(req,res){

    try{

        const email = normalizeEmail(req.body.email);
        const password = req.body.password;

        if(email==null|| password==null){
            
           // res.json({message: "Email and password are required"});
           // we must use status to identify the error so if  sucess 200 range , if user details not correct 400 rage ,if server side error 500 range
            res.status(400).json({message: "Email and password are required"});
            return;
        }
        if (!EMAIL_PATTERN.test(email)) {
            res.status(400).json({message: "A valid email address is required"});
            return;
        }
        const user = await User.findOne({email : email});

        if(user==null){

            res.status(404).json({message : `user with email ${email} not  found`});
            return;

        }

        if(!user.isEmailVerified){
            res.status(403).json({message : "Please verify your email before signing in"});
            return;
        }

        const isPWvalid = Boolean(user.password) && bcrypt.compareSync(password, user.password);

        if(!isPWvalid){
            res.status(401).json({message : "Invalid password"});
            return;
        }else{

            if(user.isBlocked){
                res.status(403).json({message : "User account is blocked"});
                return;
            }

            const token = createAccessToken(user);
            const refreshToken = createRefreshToken(user);

            res.json({
                message : `User ${user.firstname} logged in successfully`,
                token : token,
                refreshToken,
                tokenExpiresIn : "15m",
                refreshTokenExpiresIn : "30d",
                user : publicProfile(user)
            });
            return;
        }

    }catch(err){
        res.status(500).json({message: err.message});
    }
}

export async function loginWithGoogle(req, res) {
    const credential = req.body?.credential;

    if (typeof credential !== "string" || !credential) {
        res.status(400).json({ message: "Google credential is required" });
        return;
    }

    let payload;
    try {
        const ticket = await new OAuth2Client(GOOGLE_CLIENT_ID).verifyIdToken({
            idToken: credential,
            audience: GOOGLE_CLIENT_ID,
        });
        payload = ticket.getPayload();
    } catch {
        res.status(401).json({ message: "Invalid Google credential" });
        return;
    }

    if (!payload?.email || payload.email_verified !== true) {
        res.status(401).json({ message: "Google account must have a verified email address" });
        return;
    }

    try {
        const email = normalizeEmail(payload.email);
        let user = await User.findOne({ email });

        if (user?.isBlocked) {
            res.status(403).json({ message: "User account is blocked" });
            return;
        }

        if (!user) {
            const nameParts = String(payload.name || "Google User").trim().split(/\s+/);
            user = new User({
                email,
                firstname: payload.given_name || nameParts[0] || "Google",
                lastname: payload.family_name || nameParts.slice(1).join(" ") || "User",
                telephone: "",
                image: payload.picture || "/default-profile.png",
                isEmailVerified: true,
            });
        } else if (!user.isEmailVerified) {
            user.isEmailVerified = true;
            user.emailVerificationOtpHash = undefined;
            user.emailVerificationOtpExpiresAt = undefined;
        }

        await user.save();
        res.json({
            message: `User ${user.firstname} logged in successfully`,
            token: createAccessToken(user),
            refreshToken: createRefreshToken(user),
            tokenExpiresIn: "15m",
            refreshTokenExpiresIn: "30d",
            user: publicProfile(user),
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
}
