import mongoose from 'mongoose';
import { env } from '../config/env.js';
import FaceProfile from '../models/FaceProfile.js';
import User from '../models/User.js';
import VerificationAudit from '../models/VerificationAudit.js';
import { ApiError } from '../utils/ApiError.js';
import {
  generateAccessToken,
  issueRefreshToken,
} from '../utils/generateToken.js';
import { forwardFaceEmbedding } from './ai.service.js';
import { cosineSimilarity } from './duplicateDetection.service.js';
import { consumeVerificationChallenge } from './faceChallenge.service.js';
import { decryptEmbedding } from './faceEncryption.service.js';
import { forwardLivenessAnalysis } from './liveness.service.js';
import {
  assertAccountNotLocked,
  clearFailedVerifications,
  recordFailedVerification,
} from '../utils/faceVerification.utils.js';

const MIN_FACE_SIZE_PX = 80;
const MIN_FACE_CONFIDENCE = 0.7;

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(503, 'Database is unavailable. Please ensure MongoDB is running.');
  }
}

async function writeAudit({
  userId = null,
  method,
  result,
  livenessStatus = 'skipped',
  failureCategory = null,
  challengeId = null,
  ipAddress = '',
}) {
  try {
    await VerificationAudit.create({
      user: userId,
      method,
      result,
      livenessStatus,
      failureCategory,
      challengeId,
      ipAddress,
    });
  } catch {
    // Never break verification flow on audit write failure
  }
}

export async function getFaceAuthStatus(userId) {
  ensureDbConnected();
  const profile = await FaceProfile.findOne({ user: userId, status: 'active' });
  return {
    isRegistered: Boolean(profile),
    verificationConsentGiven: Boolean(profile?.verificationConsentGiven),
    verificationConsentAt: profile?.verificationConsentAt || null,
    status: profile?.status || 'none',
  };
}

export async function grantVerificationConsent(userId, ipAddress = '') {
  ensureDbConnected();
  const profile = await FaceProfile.findOne({ user: userId, status: 'active' });
  if (!profile) {
    throw new ApiError(
      404,
      'No active face profile found. Please register your face first.'
    );
  }

  profile.verificationConsentGiven = true;
  profile.verificationConsentAt = new Date();
  await profile.save();

  await writeAudit({
    userId,
    method: 'consent_granted',
    result: 'updated',
    ipAddress,
  });

  return {
    isRegistered: true,
    verificationConsentGiven: true,
    verificationConsentAt: profile.verificationConsentAt,
  };
}

export async function withdrawVerificationConsent(userId, ipAddress = '') {
  ensureDbConnected();
  const deleted = await FaceProfile.findOneAndDelete({ user: userId });

  await writeAudit({
    userId,
    method: 'consent_withdrawn',
    result: 'updated',
    ipAddress,
  });

  return {
    isRegistered: false,
    verificationConsentGiven: false,
    profileRemoved: Boolean(deleted),
  };
}

async function runLivenessAndOneToOneMatch({
  profile,
  files,
  challengeType,
}) {
  const livenessRes = await forwardLivenessAnalysis(files, challengeType);
  const liveness = livenessRes?.liveness || {
    status: 'inconclusive',
    challengeCompleted: false,
    reason: 'Liveness result unavailable.',
  };

  if (liveness.status !== 'passed') {
    return {
      ok: false,
      outcome: liveness.status === 'failed' ? 'rejected' : 'inconclusive',
      livenessStatus: liveness.status,
      reason: liveness.reason || 'Liveness verification did not pass.',
    };
  }

  const bestFrame = files[files.length - 1];
  const embRes = await forwardFaceEmbedding(bestFrame);
  const faces = Array.isArray(embRes?.data?.faces) ? embRes.data.faces : [];

  if (faces.length === 0) {
    return {
      ok: false,
      outcome: 'retry',
      livenessStatus: liveness.status,
      reason: 'No face detected in captured frame. Please retry.',
    };
  }
  if (faces.length > 1) {
    return {
      ok: false,
      outcome: 'retry',
      livenessStatus: liveness.status,
      reason: 'Multiple faces detected. Ensure only your face is visible.',
    };
  }

  const liveFace = faces[0];
  if (
    liveFace.width < MIN_FACE_SIZE_PX ||
    liveFace.height < MIN_FACE_SIZE_PX ||
    liveFace.confidence < MIN_FACE_CONFIDENCE
  ) {
    return {
      ok: false,
      outcome: 'retry',
      livenessStatus: liveness.status,
      reason: 'Face quality is too low. Improve lighting and face the camera directly.',
    };
  }

  let storedEmbedding = null;
  if (profile.encryptedEmbedding?.ciphertext) {
    storedEmbedding = decryptEmbedding(profile.encryptedEmbedding);
  } else if (Array.isArray(profile.embedding) && profile.embedding.length === 512) {
    storedEmbedding = profile.embedding;
  }

  if (!storedEmbedding) {
    throw new ApiError(500, 'Stored face template is unavailable.');
  }

  const similarity = cosineSimilarity(liveFace.embedding, storedEmbedding);
  const threshold = env.faceVerificationThreshold;

  if (similarity >= threshold) {
    return {
      ok: true,
      outcome: 'verified',
      livenessStatus: liveness.status,
      reason: 'Face verification succeeded.',
    };
  }

  return {
    ok: false,
    outcome: 'failed',
    livenessStatus: liveness.status,
    reason: 'Face did not match the registered profile.',
  };
}

export async function verifyAuthenticatedFace({
  userId,
  challengeId,
  files,
  ipAddress = '',
}) {
  ensureDbConnected();
  const lockKey = `verify:${userId.toString()}`;
  assertAccountNotLocked(lockKey);

  const challenge = consumeVerificationChallenge({
    challengeId,
    userId,
    purpose: 'verify',
  });

  const profile = await FaceProfile.findOne({ user: userId, status: 'active' }).select(
    '+encryptedEmbedding +embedding'
  );
  if (!profile) {
    throw new ApiError(404, 'No active registered face profile found.');
  }
  if (!profile.verificationConsentGiven) {
    throw new ApiError(
      403,
      'Face verification consent is required before verifying your identity.'
    );
  }

  const outcome = await runLivenessAndOneToOneMatch({
    profile,
    files,
    challengeType: challenge.challengeType,
  });

  await writeAudit({
    userId,
    method: 'face_verify',
    result: outcome.ok ? 'verified' : outcome.outcome === 'inconclusive' ? 'inconclusive' : 'failed',
    livenessStatus: outcome.livenessStatus,
    failureCategory: outcome.ok ? null : outcome.outcome,
    challengeId,
    ipAddress,
  });

  if (!outcome.ok) {
    recordFailedVerification(lockKey);
    return {
      verified: false,
      status: outcome.outcome,
      livenessStatus: outcome.livenessStatus,
      message: outcome.reason,
    };
  }

  clearFailedVerifications(lockKey);
  return {
    verified: true,
    status: 'verified',
    livenessStatus: outcome.livenessStatus,
    message: outcome.reason,
  };
}

const GENERIC_FACE_LOGIN_ERROR =
  'Face verification failed. Please try again or sign in with your password.';

export async function loginWithFace({
  email,
  challengeId,
  files,
  ipAddress = '',
}) {
  ensureDbConnected();
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail) {
    throw new ApiError(400, 'Email address is required for face login.');
  }

  const lockKey = `login:${normalizedEmail}`;
  assertAccountNotLocked(lockKey);

  const challenge = consumeVerificationChallenge({
    challengeId,
    email: normalizedEmail,
    purpose: 'login',
  });

  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !user.isActive) {
    recordFailedVerification(lockKey);
    await writeAudit({
      userId: user?._id || null,
      method: 'face_login',
      result: 'failed',
      failureCategory: 'account_unavailable',
      challengeId,
      ipAddress,
    });
    throw new ApiError(401, GENERIC_FACE_LOGIN_ERROR);
  }

  const profile = await FaceProfile.findOne({
    user: user._id,
    status: 'active',
  }).select('+encryptedEmbedding +embedding');

  if (!profile || !profile.verificationConsentGiven) {
    recordFailedVerification(lockKey);
    await writeAudit({
      userId: user._id,
      method: 'face_login',
      result: 'failed',
      failureCategory: 'profile_or_consent_missing',
      challengeId,
      ipAddress,
    });
    throw new ApiError(401, GENERIC_FACE_LOGIN_ERROR);
  }

  const outcome = await runLivenessAndOneToOneMatch({
    profile,
    files,
    challengeType: challenge.challengeType,
  });

  await writeAudit({
    userId: user._id,
    method: 'face_login',
    result: outcome.ok ? 'verified' : outcome.outcome === 'inconclusive' ? 'inconclusive' : 'failed',
    livenessStatus: outcome.livenessStatus,
    failureCategory: outcome.ok ? null : outcome.outcome,
    challengeId,
    ipAddress,
  });

  if (!outcome.ok) {
    recordFailedVerification(lockKey);
    throw new ApiError(401, GENERIC_FACE_LOGIN_ERROR);
  }

  clearFailedVerifications(lockKey);
  user.lastLogin = new Date();
  await user.save();

  const token = generateAccessToken(user);
  const { rawToken: refreshToken } = await issueRefreshToken(user._id);
  return {
    user: user.toJSON(),
    token,
    refreshToken,
    livenessStatus: outcome.livenessStatus,
  };
}
