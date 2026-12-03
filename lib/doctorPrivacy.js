const crypto = require("crypto");

function getEncryptionKey() {
  const secret = process.env.CNIC_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!secret) throw new Error("CNIC encryption key is not configured");
  return crypto.createHash("sha256").update(secret).digest();
}

function encryptCnic(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64")).join(".");
}

function encryptDocument(content) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(content), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
}

function decryptDocument(content) {
  const payload = Buffer.from(content);
  if (payload.length < 28) throw new Error("Stored verification document is invalid");
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]);
}

function decryptCnic(value) {
  if (!value) return null;
  const [iv, tag, encrypted] = value.split(".").map((part) => Buffer.from(part, "base64"));
  const decipher = crypto.createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

function sanitizeProvider(provider) {
  if (!provider) return provider;
  const {
    cnicEncrypted,
    fatherName,
    dateOfBirth,
    gender,
    residentialAddress,
    medicalCollege,
    graduationYear,
    postgraduateQualification,
    pmdcRegisteredName,
    pmdcRegisteredNumber,
    pmdcQualification,
    pmdcLicenseStatus,
    pmdcLicenseValidUntil,
    pmdcVerificationResult,
    identityConfirmed,
    qualificationsConfirmed,
    registrationConfirmed,
    verificationNotes,
    verificationDocuments,
    ...safeProvider
  } = provider;
  return safeProvider;
}

module.exports = { encryptCnic, decryptCnic, encryptDocument, decryptDocument, sanitizeProvider };
