import express from "express";
import {createUser, getUsers, loginUser, resendEmailOtp, verifyEmail} from "../controllers/userController.js";

const userRouter = express.Router();

userRouter.post("/", createUser);
userRouter.post("/login", loginUser);
userRouter.post("/verify-email", verifyEmail);
userRouter.post("/resend-email-otp", resendEmailOtp);
userRouter.get("/", getUsers);


export default userRouter;
