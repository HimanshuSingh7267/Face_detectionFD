import { env } from '../config/env.js';
import FaceProfile from '../models/FaceProfile.js';
import { decryptEmbedding } from './faceEncryption.service.js';

export function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length !== vecB.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i += 1) {
    const a = Number(vecA[i]);
    const b = Number(vecB[i]);
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return Math.max(-1, Math.min(1, dot / denom));
}

export async function checkCrossUserDuplicate({ userId, candidateEmbedding }) {
  const otherProfiles = await FaceProfile.find({
    user: { $ne: userId },
    status: 'active',
  })
    .select('+encryptedEmbedding +embedding')
    .lean();

  let maxSimilarity = -1;
  let comparedCount = 0;

  for (const profile of otherProfiles) {
    let existingEmbedding = null;
    try {
      if (profile.encryptedEmbedding?.ciphertext) {
        existingEmbedding = decryptEmbedding(profile.encryptedEmbedding);
      } else if (Array.isArray(profile.embedding) && profile.embedding.length === 512) {
        existingEmbedding = profile.embedding;
      }
    } catch {
      // Skip corrupted/unreadable record without crashing registration check
      continue;
    }

    if (!existingEmbedding) continue;
    comparedCount += 1;

    const sim = cosineSimilarity(candidateEmbedding, existingEmbedding);
    if (sim > maxSimilarity) {
      maxSimilarity = sim;
    }
  }

  const highThreshold = env.duplicateHighThreshold;
  const inconclusiveThreshold = env.duplicateInconclusiveThreshold;

  if (comparedCount === 0 || maxSimilarity < inconclusiveThreshold) {
    return {
      outcome: 'no_duplicate',
      duplicateDetected: false,
      requiresReview: false,
      comparedProfiles: comparedCount,
      message: 'No likely duplicate detected.',
    };
  }

  if (maxSimilarity >= highThreshold) {
    return {
      outcome: 'possible_duplicate',
      duplicateDetected: true,
      requiresReview: true,
      comparedProfiles: comparedCount,
      message:
        'Possible duplicate face detected. Automatic enrollment has been paused for review.',
    };
  }

  return {
    outcome: 'inconclusive',
    duplicateDetected: false,
    requiresReview: true,
    comparedProfiles: comparedCount,
    message:
      'Duplicate check was inconclusive. Please improve lighting, face the camera directly, and try again.',
  };
}
