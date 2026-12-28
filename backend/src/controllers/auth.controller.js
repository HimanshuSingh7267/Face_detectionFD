import {
  changeUserPassword,
  getUserProfile,
  loginUser,
  logoutUserSession,
  refreshUserSession,
  registerUser,
  updateUserProfile,
} from '../services/auth.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function registerController(req, res, next) {
  try {
    const result = await registerUser(req.body);
    return ApiResponse.success(
      res,
      201,
      'User registered successfully.',
      result
    );
  } catch (error) {
    return next(error);
  }
}

export async function loginController(req, res, next) {
  try {
    const result = await loginUser(req.body);
    return ApiResponse.success(res, 200, 'Login successful.', result);
  } catch (error) {
    return next(error);
  }
}

export async function getMeController(req, res, next) {
  try {
    const user = await getUserProfile(req.user._id);
    return ApiResponse.success(res, 200, 'Profile fetched successfully.', { user });
  } catch (error) {
    return next(error);
  }
}

export async function updateProfileController(req, res, next) {
  try {
    const user = await updateUserProfile(req.user._id, req.body);
    return ApiResponse.success(res, 200, 'Profile updated successfully.', { user });
  } catch (error) {
    return next(error);
  }
}

export async function changePasswordController(req, res, next) {
  try {
    await changeUserPassword(req.user._id, req.body);
    return ApiResponse.success(res, 200, 'Password changed successfully.');
  } catch (error) {
    return next(error);
  }
}

export async function refreshTokenController(req, res, next) {
  try {
    const result = await refreshUserSession(req.body?.refreshToken);
    return ApiResponse.success(res, 200, 'Session refreshed.', result);
  } catch (error) {
    return next(error);
  }
}

export async function logoutController(req, res, next) {
  try {
    await logoutUserSession(req.user._id, req.body?.refreshToken);
    return ApiResponse.success(res, 200, 'Logged out successfully.');
  } catch (error) {
    return next(error);
  }
}
