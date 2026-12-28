import {
  decryptBiometricVector,
  encryptBiometricVector,
} from './encryption.service.js';

export function encryptEmbedding(embedding) {
  return encryptBiometricVector(embedding);
}

export function decryptEmbedding(encryptedPayload) {
  return decryptBiometricVector(encryptedPayload);
}
