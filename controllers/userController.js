import User from '../models/user.js';
import bcrypt from 'bcrypt';
import jwd from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import dotenv from 'dotenv';
dotenv.config();

const smtpTransport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {
        user: process.env.APP_EMAIL,
        pass: process.env.APP_PASSWORD,
    },
});

function generateOtp() {
    return crypto.randomInt(100000, 1000000).toString();
}

export async function createUser(req,res){

    try{
        const {email, firstname, lastname, telephone, password} = req.body;

        if (!email || !firstname || !lastname || !telephone || !password) {
            res.status(400).json({message: "Email, first name, last name, telephone and password are required"});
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
        })

        const otp = generateOtp();
        newUser.emailVerificationOtpHash = await bcrypt.hash(otp, 10);
        newUser.emailVerificationOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await newUser.save();
        try {
            await smtpTransport.sendMail({
                from: process.env.APP_EMAIL,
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
        res.status(500).json({message : err.message})
    }
}

export async function getUsers(req,res){
    try {
        const users = await User.find({}, {
            password: 0,
        }).sort({createdAt: -1});
        res.json(users);
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function verifyEmail(req,res){
    try {
        const {email, otp} = req.body;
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
        const {email} = req.body;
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

        await smtpTransport.sendMail({
            from: process.env.APP_EMAIL,
            to: user.email,
            subject: "Your i-Computer email verification code",
            html: `<h2>Email verification</h2><h1>${otp}</h1><p>This code expires in 10 minutes.</p>`,
        });

        res.json({message: `A new 6-digit code was sent to ${user.email}.`});
    } catch (err) {
        res.status(500).json({message: err.message});
    }
}

export async function loginUser(req,res){

    try{

        const email = req.body.email;
        const password = req.body.password;

        if(email==null|| password==null){
            
           // res.json({message: "Email and password are required"});
           // we must use status to identify the error so if  sucess 200 range , if user details not correct 400 rage ,if server side error 500 range
            res.status(400).json({message: "Email and password are required"});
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

        const isPWvalid = bcrypt.compareSync(password, user.password);

        if(!isPWvalid){
            res.status(401).json({message : "Invalid password"});
            return;
        }else{

            if(user.isBlocked){
                res.status(403).json({message : "User account is blocked"});
                return;
            }

            //create the jwt token with the user details and send it to the client
            const token = jwd.sign(
                {
                    email: user.email,
                    firstname: user.firstname,
                    lastname: user.lastname,
                    isAdmin: user.isAdmin,
                    isBlocked : user.isBlocked,
                    isEmailVerified : user.isEmailVerified,
                    image : user.image
                },
                process.env.JWT_SECRET // Replace with your own secret key
            )

            res.json({
                message : `User ${user.firstname} logged in successfully`,
                token : token,
                user : {
                    email : user.email,
                    firstname : user.firstname,
                    lastname : user.lastname,
                    isAdmin : user.isAdmin,
                    isEmailVerified : user.isEmailVerified
                }
            });
            return;
        }

    }catch(err){
        res.status(500).json({message: err.message});
    }
}
