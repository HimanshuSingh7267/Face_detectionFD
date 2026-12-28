import mongoose from 'mongoose';
import RefreshToken from '../models/RefreshToken.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import {
  generateAccessToken,
  hashRefreshToken,
  issueRefreshToken,
} from '../utils/generateToken.js';

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Database is unavailable. Please ensure MongoDB is running.'
    );
  }
}

export async function registerUser({ name, email, password }) {
  ensureDbConnected();
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: 'user',
  });

  const token = generateAccessToken(user);
  const { rawToken: refreshToken } = await issueRefreshToken(user._id);
  return {
    user: user.toJSON(),
    token,
    refreshToken,
  };
}

export async function loginUser({ email, password }) {
  ensureDbConnected();
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account is inactive. Please contact support.');
  }

  user.lastLogin = new Date();
  await user.save();

  const token = generateAccessToken(user);
  const { rawToken: refreshToken } = await issueRefreshToken(user._id);
  return {
    user: user.toJSON(),
    token,
    refreshToken,
  };
}

export async function refreshUserSession(rawRefreshToken) {
  ensureDbConnected();
  if (!rawRefreshToken || typeof rawRefreshToken !== 'string') {
    throw new ApiError(401, 'Refresh token is required.');
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);
  const existing = await RefreshToken.findOne({ tokenHash });
  if (!existing) {
    throw new ApiError(401, 'Invalid refresh token.');
  }

  // Reuse detection: if an already-revoked token is replayed, revoke all user sessions
  if (existing.revokedAt) {
    await RefreshToken.updateMany(
      { user: existing.user, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await User.findByIdAndUpdate(existing.user, { $inc: { tokenVersion: 1 } });
    throw new ApiError(
      401,
      'Refresh token reuse detected. All sessions have been revoked.'
    );
  }

  if (existing.expiresAt <= new Date()) {
    existing.revokedAt = new Date();
    await existing.save();
    throw new ApiError(401, 'Refresh token has expired. Please log in again.');
  }

  const user = await User.findById(existing.user);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User account is unavailable.');
  }

  const { rawToken: newRefreshToken, tokenHash: newHash } =
    await issueRefreshToken(user._id);
  existing.revokedAt = new Date();
  existing.replacedByHash = newHash;
  await existing.save();

  const token = generateAccessToken(user);
  return {
    user: user.toJSON(),
    token,
    refreshToken: newRefreshToken,
  };
}

export async function logoutUserSession(userId, rawRefreshToken = null) {
  ensureDbConnected();
  if (rawRefreshToken && typeof rawRefreshToken === 'string') {
    const tokenHash = hashRefreshToken(rawRefreshToken);
    await RefreshToken.updateOne(
      { tokenHash, user: userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  } else {
    await RefreshToken.updateMany(
      { user: userId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  await User.findByIdAndUpdate(userId, { $inc: { tokenVersion: 1 } });
  return true;
}

export async function getUserProfile(userId) {
  ensureDbConnected();
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return user.toJSON();
}

export async function updateUserProfile(userId, { name, profileImage }) {
  ensureDbConnected();
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (name !== undefined) {
    user.name = name.trim();
  }
  if (profileImage !== undefined) {
    user.profileImage = profileImage.trim();
  }

  await user.save();
  return user.toJSON();
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
  ensureDbConnected();
  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  await RefreshToken.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
  return true;
}
