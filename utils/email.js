import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const smtpTransport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465 ||
        String(process.env.SMTP_SECURE || "").toLowerCase() === "true",
    requireTLS: Number(process.env.SMTP_PORT || 587) !== 465,
    auth: {
        user: process.env.APP_EMAIL,
        pass: process.env.APP_PASSWORD,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
});

export async function verifySmtp() {
    if (!process.env.APP_EMAIL || !process.env.APP_PASSWORD) {
        throw new Error("APP_EMAIL and APP_PASSWORD must be set for SMTP");
    }
    await smtpTransport.verify();
}

export async function sendAppEmail({ to, subject, html, text }) {
    if (!process.env.APP_EMAIL || !process.env.APP_PASSWORD) {
        throw new Error("APP_EMAIL and APP_PASSWORD must be set for SMTP");
    }
    const fromEmail = process.env.SMTP_FROM_EMAIL || process.env.APP_EMAIL;
    const fromName = process.env.SMTP_FROM_NAME;

    return smtpTransport.sendMail({
        from: fromName ? { name: fromName, address: fromEmail } : fromEmail,
        to,
        subject,
        html,
        text,
    });
}
