import crypto from 'crypto';
import { ApiError } from '../utils/ApiError.js';

const CHALLENGE_TTL_MS = 60 * 1000;

const CHALLENGE_POOL = [
  {
    type: 'center_steady',
    instructions: [
      'Look directly at the camera',
      'Hold steady while frames are captured',
    ],
  },
  {
    type: 'turn_left',
    instructions: [
      'Look directly at the camera',
      'Slowly turn your head slightly to the left',
    ],
  },
  {
    type: 'turn_right',
    instructions: [
      'Look directly at the camera',
      'Slowly turn your head slightly to the right',
    ],
  },
];

const challengeStore = new Map();

function purgeExpiredChallenges() {
  const now = Date.now();
  for (const [id, entry] of challengeStore.entries()) {
    if (entry.expiresAt <= now) {
      challengeStore.delete(id);
    }
  }
}

export function createVerificationChallenge({ userId = null, email = null, purpose = 'verify' }) {
  purgeExpiredChallenges();

  const normalizedEmail = email ? email.trim().toLowerCase() : null;
  if (purpose === 'verify' && !userId) {
    throw new ApiError(401, 'Authenticated user is required for verification challenge.');
  }
  if (purpose === 'login' && !normalizedEmail) {
    throw new ApiError(400, 'Email address is required to start face login.');
  }

  const challengeId = crypto.randomBytes(24).toString('hex');
  const selected =
    CHALLENGE_POOL[crypto.randomInt(0, CHALLENGE_POOL.length)];
  const expiresAt = Date.now() + CHALLENGE_TTL_MS;

  challengeStore.set(challengeId, {
    challengeId,
    userId: userId ? userId.toString() : null,
    email: normalizedEmail,
    purpose,
    challengeType: selected.type,
    instructions: selected.instructions,
    expiresAt,
    used: false,
  });

  return {
    challengeId,
    challengeType: selected.type,
    expiresIn: Math.floor(CHALLENGE_TTL_MS / 1000),
    instructions: selected.instructions,
  };
}

export function consumeVerificationChallenge({
  challengeId,
  userId = null,
  email = null,
  purpose = 'verify',
}) {
  if (!challengeId || typeof challengeId !== 'string') {
    throw new ApiError(400, 'A valid challengeId is required.');
  }

  const entry = challengeStore.get(challengeId);
  if (!entry) {
    throw new ApiError(400, 'Invalid or expired verification challenge. Please request a new one.');
  }

  if (entry.used) {
    challengeStore.delete(challengeId);
    throw new ApiError(400, 'Verification challenge has already been used. Please request a new one.');
  }

  if (entry.expiresAt <= Date.now()) {
    challengeStore.delete(challengeId);
    throw new ApiError(400, 'Verification challenge has expired. Please request a new one.');
  }

  if (entry.purpose !== purpose) {
    throw new ApiError(403, 'Challenge purpose mismatch.');
  }

  if (purpose === 'verify') {
    if (!userId || entry.userId !== userId.toString()) {
      throw new ApiError(403, 'Challenge does not belong to the current user.');
    }
  } else if (purpose === 'login') {
    const normalizedEmail = email ? email.trim().toLowerCase() : null;
    if (!normalizedEmail || entry.email !== normalizedEmail) {
      throw new ApiError(403, 'Challenge does not match the claimed account.');
    }
  }

  // Mark used atomically before async AI work to prevent replay/race conditions
  entry.used = true;
  challengeStore.delete(challengeId);
  return entry;
}

export function _clearChallengeStoreForTest() {
  challengeStore.clear();
}
