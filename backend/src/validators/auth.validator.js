import { ApiError } from '../utils/ApiError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function assertPasswordPolicy(password) {
  if (typeof password !== 'string' || !PASSWORD_POLICY_REGEX.test(password)) {
    throw new ApiError(
      400,
      'Password must be at least 8 characters long and include uppercase, lowercase, and a number.'
    );
  }
}

export function validateRegister(req, _res, next) {
  const { name, email, password } = req.body || {};

  if (!name || typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
    return next(new ApiError(400, 'Name must be between 2 and 80 characters.'));
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return next(new ApiError(400, 'Please provide a valid email address.'));
  }

  try {
    assertPasswordPolicy(password);
  } catch (err) {
    return next(err);
  }

  return next();
}

export function validateLogin(req, _res, next) {
  const { email, password } = req.body || {};

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return next(new ApiError(400, 'Please provide a valid email address.'));
  }

  if (!password || typeof password !== 'string') {
    return next(new ApiError(400, 'Password is required.'));
  }

  return next();
}

export function validateUpdateProfile(req, _res, next) {
  const { name, profileImage, role } = req.body || {};

  if (role !== undefined) {
    return next(new ApiError(403, 'Role cannot be modified through profile updates.'));
  }

  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) {
      return next(new ApiError(400, 'Name must be between 2 and 80 characters.'));
    }
  }

  if (profileImage !== undefined && typeof profileImage !== 'string') {
    return next(new ApiError(400, 'Profile image must be a valid string or URL.'));
  }

  if (name === undefined && profileImage === undefined) {
    return next(new ApiError(400, 'Provide at least one profile field to update.'));
  }

  return next();
}

export function validateChangePassword(req, _res, next) {
  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || typeof currentPassword !== 'string') {
    return next(new ApiError(400, 'Current password is required.'));
  }

  try {
    assertPasswordPolicy(newPassword);
  } catch (err) {
    return next(err);
  }

  if (currentPassword === newPassword) {
    return next(new ApiError(400, 'New password must be different from current password.'));
  }

  return next();
}
