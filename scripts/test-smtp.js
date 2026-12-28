import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465 ||
        String(process.env.SMTP_SECURE || "").toLowerCase() === "true",
    requireTLS: Number(process.env.SMTP_PORT || 587) !== 465,
    auth: {
        user: process.env.APP_EMAIL,
        pass: process.env.APP_PASSWORD,
    },
});

if (!process.env.APP_EMAIL || !process.env.APP_PASSWORD || !process.env.TEST_EMAIL) {
    throw new Error("Set APP_EMAIL, APP_PASSWORD, and TEST_EMAIL before running the SMTP test");
}

await transporter.verify();
console.log("SMTP connection verified");

const info = await transporter.sendMail({
    from: process.env.SMTP_FROM_NAME
        ? { name: process.env.SMTP_FROM_NAME, address: process.env.SMTP_FROM_EMAIL || process.env.APP_EMAIL }
        : (process.env.SMTP_FROM_EMAIL || process.env.APP_EMAIL),
    to: process.env.TEST_EMAIL,
    subject: "SMTP Delivery Test",
    text: "Testing Gmail SMTP from the production backend.",
});

console.log({
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    response: info.response,
});
