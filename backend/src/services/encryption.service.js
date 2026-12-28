import crypto from 'crypto';
import {
  getActiveEncryptionKey,
  getEncryptionKeyByVersion,
} from './keyManagement.service.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

export function encryptBiometricVector(embedding) {
  if (!Array.isArray(embedding) || embedding.length !== 512) {
    throw new Error('Embedding must be a 512-dimensional numeric array.');
  }

  const { version, key } = getActiveEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const floatBuf = Buffer.from(new Float32Array(embedding).buffer);

  try {
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(floatBuf), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      iv: iv.toString('base64'),
      authTag: authTag.toString('base64'),
      ciphertext: encrypted.toString('base64'),
      keyVersion: version,
    };
  } finally {
    floatBuf.fill(0);
  }
}

export function decryptBiometricVector(encryptedPayload) {
  if (
    !encryptedPayload ||
    !encryptedPayload.iv ||
    !encryptedPayload.authTag ||
    !encryptedPayload.ciphertext
  ) {
    throw new Error('Invalid encrypted embedding payload.');
  }

  const keyVersion = encryptedPayload.keyVersion || 'v1';
  const key = getEncryptionKeyByVersion(keyVersion);
  const iv = Buffer.from(encryptedPayload.iv, 'base64');
  const authTag = Buffer.from(encryptedPayload.authTag, 'base64');
  const ciphertext = Buffer.from(encryptedPayload.ciphertext, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  try {
    const floats = new Float32Array(
      decrypted.buffer,
      decrypted.byteOffset,
      decrypted.byteLength / Float32Array.BYTES_PER_ELEMENT
    );
    return Array.from(floats);
  } finally {
    decrypted.fill(0);
  }
}
