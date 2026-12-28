import {
  deleteUserFaceProfile,
  getRegistrationStatus,
  registerUserFace,
} from '../services/faceRegistration.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getFaceRegistrationStatusController(req, res, next) {
  try {
    const result = await getRegistrationStatus(req.user._id);
    return ApiResponse.success(
      res,
      200,
      'Face registration status retrieved successfully.',
      result
    );
  } catch (error) {
    return next(error);
  }
}

export async function registerFaceController(req, res, next) {
  try {
    const result = await registerUserFace({
      userId: req.user._id,
      file: req.file,
      consentAccepted: req.body?.consentAccepted,
    });
    return ApiResponse.success(
      res,
      201,
      'Face registered successfully.',
      result
    );
  } catch (error) {
    return next(error);
  }
}

export async function deleteFaceRegistrationController(req, res, next) {
  try {
    const result = await deleteUserFaceProfile(req.user._id);
    return ApiResponse.success(
      res,
      200,
      'Face registration removed successfully.',
      result
    );
  } catch (error) {
    return next(error);
  }
}
