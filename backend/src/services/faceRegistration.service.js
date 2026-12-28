import mongoose from 'mongoose';
import FaceProfile from '../models/FaceProfile.js';
import { ApiError } from '../utils/ApiError.js';
import { forwardFaceEmbedding } from './ai.service.js';
import { checkCrossUserDuplicate } from './duplicateDetection.service.js';
import { encryptEmbedding } from './faceEncryption.service.js';

const MIN_FACE_SIZE_PX = 80;
const MIN_FACE_CONFIDENCE = 0.7;

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Database is unavailable. Please ensure MongoDB is running.'
    );
  }
}

export async function getRegistrationStatus(userId) {
  ensureDbConnected();
  const profile = await FaceProfile.findOne({ user: userId, status: 'active' });
  if (!profile) {
    return {
      isRegistered: false,
      profile: null,
    };
  }

  return {
    isRegistered: true,
    profile: profile.toJSON(),
  };
}

export async function registerUserFace({ userId, file, consentAccepted }) {
  ensureDbConnected();

  const consent =
    consentAccepted === true ||
    consentAccepted === 'true' ||
    consentAccepted === '1';

  if (!consent) {
    throw new ApiError(
      400,
      'Explicit biometric processing and cross-user matching consent is required before registering your face.'
    );
  }

  const existing = await FaceProfile.findOne({ user: userId, status: 'active' });
  if (existing) {
    throw new ApiError(
      409,
      'Your face is already registered. Remove your existing face profile before re-registering.'
    );
  }

  const aiResponse = await forwardFaceEmbedding(file);
  const data = aiResponse?.data || {};
  const faces = Array.isArray(data.faces) ? data.faces : [];

  if (faces.length === 0) {
    throw new ApiError(
      400,
      'No face detected. Position your face clearly in front of the camera and try again.'
    );
  }

  if (faces.length > 1) {
    throw new ApiError(
      400,
      'Multiple faces detected. Ensure only your face is visible during registration.'
    );
  }

  const face = faces[0];
  if (face.width < MIN_FACE_SIZE_PX || face.height < MIN_FACE_SIZE_PX) {
    throw new ApiError(
      400,
      'Detected face is too small or too far away. Move closer to the camera and try again.'
    );
  }

  if (face.confidence < MIN_FACE_CONFIDENCE) {
    throw new ApiError(
      400,
      'Face detection confidence is too low. Improve lighting and look directly at the camera.'
    );
  }

  if (!Array.isArray(face.embedding) || face.embedding.length !== 512) {
    throw new ApiError(
      502,
      'Invalid face embedding returned by the AI recognition service.'
    );
  }

  const duplicateCheck = await checkCrossUserDuplicate({
    userId,
    candidateEmbedding: face.embedding,
  });

  if (
    duplicateCheck.outcome === 'possible_duplicate' ||
    duplicateCheck.outcome === 'inconclusive'
  ) {
    throw new ApiError(409, duplicateCheck.message, {
      outcome: duplicateCheck.outcome,
      duplicateDetected: duplicateCheck.duplicateDetected,
      requiresReview: duplicateCheck.requiresReview,
    });
  }

  const encryptedEmbedding = encryptEmbedding(face.embedding);

  const profile = await FaceProfile.create({
    user: userId,
    encryptedEmbedding,
    embeddingDim: face.embedding.length,
    modelVersion: 'arcface-onnx-v1',
    detectionConfidence: face.confidence,
    faceBox: {
      x: face.x,
      y: face.y,
      width: face.width,
      height: face.height,
    },
    consentGiven: true,
    crossUserConsentGiven: true,
    consentAcceptedAt: new Date(),
    status: 'active',
  });

  return {
    isRegistered: true,
    duplicateCheck,
    profile: profile.toJSON(),
  };
}

export async function deleteUserFaceProfile(userId) {
  ensureDbConnected();
  const deleted = await FaceProfile.findOneAndDelete({ user: userId });
  if (!deleted) {
    throw new ApiError(404, 'No registered face profile found for this account.');
  }
  return { isRegistered: false };
}
