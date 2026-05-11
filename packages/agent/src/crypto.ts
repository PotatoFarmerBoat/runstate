import { createHash, createCipheriv, createDecipheriv, randomBytes } from "crypto";

function deriveKey(agentToken: string): Buffer {
  return createHash("sha256").update(Buffer.from(agentToken, "hex")).digest();
}

export function encryptWithToken(plaintext: string, agentToken: string): string {
  const key = deriveKey(agentToken);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64");
}

export function decryptWithToken(ciphertext: string, agentToken: string): string {
  const key = deriveKey(agentToken);
  const buf = Buffer.from(ciphertext, "base64");
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const encrypted = buf.subarray(28);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return decipher.update(encrypted) + decipher.final("utf8");
}
