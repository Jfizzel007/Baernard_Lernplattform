import crypto from "node:crypto";

/**
 * AES-256-GCM encryption for user-supplied API keys at rest. The master key
 * comes from BAERNARD_KEY_ENCRYPTION_SECRET (Vercel env var, 64-char hex).
 * Each encryption call uses a fresh random IV stored alongside the ciphertext.
 *
 * Output format:
 *   - ciphertext: base64 of (cipher-output || 16-byte auth tag)
 *   - iv:         base64 of the 12-byte IV
 *
 * Tags are appended to ciphertext so we only carry two base64 strings around
 * instead of three.
 */

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;

function getMasterKey(): Buffer {
  const hex = process.env.BAERNARD_KEY_ENCRYPTION_SECRET;
  if (!hex) {
    throw new Error(
      "BAERNARD_KEY_ENCRYPTION_SECRET is not set. Refusing to encrypt/decrypt API keys."
    );
  }
  const buf = Buffer.from(hex, "hex");
  if (buf.length !== KEY_BYTES) {
    throw new Error(
      `BAERNARD_KEY_ENCRYPTION_SECRET must be ${KEY_BYTES} bytes (${KEY_BYTES * 2} hex chars). Got ${buf.length}.`
    );
  }
  return buf;
}

export interface EncryptedValue {
  ciphertext: string;
  iv: string;
}

export function encrypt(plain: string): EncryptedValue {
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, getMasterKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    ciphertext: Buffer.concat([enc, tag]).toString("base64"),
    iv: iv.toString("base64"),
  };
}

export function decrypt(v: EncryptedValue): string {
  const buf = Buffer.from(v.ciphertext, "base64");
  if (buf.length < TAG_BYTES) {
    throw new Error("Ciphertext too short to contain auth tag");
  }
  const tag = buf.subarray(buf.length - TAG_BYTES);
  const ciphertext = buf.subarray(0, buf.length - TAG_BYTES);
  const iv = Buffer.from(v.iv, "base64");
  const decipher = crypto.createDecipheriv(ALGORITHM, getMasterKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
