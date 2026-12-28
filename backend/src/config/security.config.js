import crypto from 'crypto';
import { env } from './env.js';

function deriveAes256Key(rawSecret) {
  if (/^[0-9a-fA-F]{64}$/.test(rawSecret)) {
    return Buffer.from(rawSecret, 'hex');
  }
  return crypto.createHash('sha256').update(rawSecret, 'utf8').digest();
}

export function buildKeyRing() {
  const activeVersion = process.env.FACE_ENCRYPTION_KEY_VERSION || 'v1';
  const primaryRaw =
    process.env.FACE_ENCRYPTION_KEY ||
    (env.nodeEnv === 'production' ? '' : env.jwtSecret);

  const keyRing = new Map();
  if (primaryRaw) {
    keyRing.set(activeVersion, deriveAes256Key(primaryRaw));
  }

  const prevVersion = process.env.FACE_ENCRYPTION_KEY_PREVIOUS_VERSION;
  const prevRaw = process.env.FACE_ENCRYPTION_KEY_PREVIOUS;
  if (prevVersion && prevRaw) {
    keyRing.set(prevVersion, deriveAes256Key(prevRaw));
  }

  return { activeVersion, keyRing };
}

export function validateSecurityConfig() {
  if (env.nodeEnv === 'production' && !process.env.FACE_ENCRYPTION_KEY) {
    throw new Error(
      'FACE_ENCRYPTION_KEY must be explicitly configured in production.'
    );
  }
  const { activeVersion, keyRing } = buildKeyRing();
  if (!keyRing.has(activeVersion)) {
    throw new Error(
      `Active encryption key version "${activeVersion}" is missing.`
    );
  }
}
