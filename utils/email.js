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

export async function sendAppEmail({ to, subject, html, text }) {
    const apiKey = process.env.RESEND_API_KEY;

    if (apiKey) {
        const from = process.env.EMAIL_FROM || process.env.APP_EMAIL;
        if (!from) throw new Error("EMAIL_FROM must be set when using Resend");

        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ from, to, subject, html, ...(text ? { text } : {}) }),
            signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) {
            const detail = await response.text();
            throw new Error(`Resend email failed (${response.status}): ${detail}`);
        }
        return response.json();
    }

    if (!process.env.APP_EMAIL || !process.env.APP_PASSWORD) {
        throw new Error("Set RESEND_API_KEY and EMAIL_FROM, or APP_EMAIL and APP_PASSWORD for SMTP");
    }
    return smtpTransport.sendMail({ from: process.env.APP_EMAIL, to, subject, html, text });
}
