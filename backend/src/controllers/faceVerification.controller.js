import { createVerificationChallenge } from '../services/faceChallenge.service.js';
import {
  getFaceAuthStatus,
  grantVerificationConsent,
  loginWithFace,
  verifyAuthenticatedFace,
  withdrawVerificationConsent,
} from '../services/faceVerification.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { extractClientIp } from '../utils/faceVerification.utils.js';

export async function getFaceAuthStatusController(req, res, next) {
  try {
    const data = await getFaceAuthStatus(req.user._id);
    return ApiResponse.success(
      res,
      200,
      'Face verification status retrieved.',
      data
    );
  } catch (error) {
    return next(error);
  }
}

export async function grantVerificationConsentController(req, res, next) {
  try {
    const data = await grantVerificationConsent(
      req.user._id,
      extractClientIp(req)
    );
    return ApiResponse.success(
      res,
      200,
      'Face verification consent enabled.',
      data
    );
  } catch (error) {
    return next(error);
  }
}

export async function withdrawVerificationConsentController(req, res, next) {
  try {
    const data = await withdrawVerificationConsent(
      req.user._id,
      extractClientIp(req)
    );
    return ApiResponse.success(
      res,
      200,
      'Face verification consent withdrawn and face profile removed.',
      data
    );
  } catch (error) {
    return next(error);
  }
}

export function createVerifyChallengeController(req, res, next) {
  try {
    const purpose = req.user ? 'verify' : 'login';
    const data = createVerificationChallenge({
      userId: req.user?._id || null,
      email: req.body?.email || null,
      purpose,
    });
    return res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyFaceController(req, res, next) {
  try {
    const data = await verifyAuthenticatedFace({
      userId: req.user._id,
      challengeId: req.body?.challengeId,
      files: req.files,
      ipAddress: extractClientIp(req),
    });
    return ApiResponse.success(res, 200, data.message, data);
  } catch (error) {
    return next(error);
  }
}

export async function faceLoginController(req, res, next) {
  try {
    const data = await loginWithFace({
      email: req.body?.email,
      challengeId: req.body?.challengeId,
      files: req.files,
      ipAddress: extractClientIp(req),
    });
    return ApiResponse.success(res, 200, 'Face login successful.', data);
  } catch (error) {
    return next(error);
  }
}
