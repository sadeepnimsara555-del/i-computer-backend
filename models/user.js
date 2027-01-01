import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            unique: true,
            required: true,
        },
        firstname : {
            type: String,
            required: true,
        },
        lastname : {
            type: String,
            required: true,
        },
        telephone : {
            type: String,
            required: false,
            default: "",
        },
        password : {
            type: String,
            required: false,
        },
        isAdmin : {
            type: Boolean,
            default: false,
        },
        isBlocked : {
            type: Boolean,
            default: false,
        },
        tokenVersion : {
            type: Number,
            default: 0,
        },
        isEmailVerified : {
            type: Boolean,
            default: false,
            required: true,
        },
        emailVerificationOtpHash : {
            type: String,
            required: false,
        },
        emailVerificationOtpExpiresAt : {
            type: Date,
            required: false,
        },
        pendingEmail : {
            type: String,
            required: false,
        },
        emailChangeOtpHash : {
            type: String,
            required: false,
        },
        emailChangeOtpExpiresAt : {
            type: Date,
            required: false,
        },
        passwordChangeOtpHash : {
            type: String,
            required: false,
        },
        passwordChangeOtpExpiresAt : {
            type: Date,
            required: false,
        },
        pendingPasswordHash : {
            type: String,
            required: false,
        },
        image : {
            type: String,
            required: false,
            default : "/default-profile.png"
        },
    }
)

const User = mongoose.model("user", userSchema)

export default User;