import { buildKeyRing } from '../config/security.config.js';

export function getActiveEncryptionKey() {
  const { activeVersion, keyRing } = buildKeyRing();
  const key = keyRing.get(activeVersion);
  if (!key) {
    throw new Error(
      `Active biometric encryption key (${activeVersion}) is not configured.`
    );
  }
  return { version: activeVersion, key };
}

export function getEncryptionKeyByVersion(version = 'v1') {
  const { keyRing } = buildKeyRing();
  const key = keyRing.get(version);
  if (!key) {
    throw new Error(
      `Biometric encryption key for version "${version}" is not available.`
    );
  }
  return key;
}
