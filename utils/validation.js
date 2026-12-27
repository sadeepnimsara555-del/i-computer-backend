export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
}

export function isValidTelephone(value) {
    const telephone = String(value || "").trim();
    const digitCount = (telephone.match(/\d/g) || []).length;
    return /^\+?[0-9][0-9 ()-]*[0-9]$/.test(telephone) && digitCount >= 7 && digitCount <= 15;
}

export function isStrongPassword(value) {
    return typeof value === "string" &&
        value.length >= 8 &&
        /[a-z]/.test(value) &&
        /[A-Z]/.test(value) &&
        /\d/.test(value);
}
