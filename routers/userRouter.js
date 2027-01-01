import express from "express";
import {
    createUser,
    getUsers,
    getProfile,
    loginUser,
    loginWithGoogle,
    resendEmailOtp,
    updateProfile,
    requestEmailChange,
    verifyEmailChange,
    requestPasswordChange,
    verifyPasswordChange,
    verifyEmail,
    updateUser,
    deleteUser,
    setUserBlocked,
    refreshSession,
    logout,
} from "../controllers/userController.js";
import authenticate from "../middlewares/auth.js";

const userRouter = express.Router();

userRouter.post("/", createUser);
userRouter.post("/login", loginUser);
userRouter.post("/google", loginWithGoogle);
userRouter.post("/refresh", refreshSession);
userRouter.post("/logout", authenticate, logout);
userRouter.post("/verify-email", verifyEmail);
userRouter.post("/resend-email-otp", resendEmailOtp);
userRouter.get("/me", authenticate, getProfile);
userRouter.put("/me", authenticate, updateProfile);
userRouter.post("/me/request-email-change", authenticate, requestEmailChange);
userRouter.post("/me/verify-email-change", authenticate, verifyEmailChange);
userRouter.post("/me/request-password-change", authenticate, requestPasswordChange);
userRouter.post("/me/verify-password-change", authenticate, verifyPasswordChange);
userRouter.get("/", authenticate, getUsers);
userRouter.put("/:id", authenticate, updateUser);
userRouter.delete("/:id", authenticate, deleteUser);
userRouter.patch("/:id/block", authenticate, setUserBlocked);


export default userRouter;
