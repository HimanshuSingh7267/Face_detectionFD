import { ApiError } from './ApiError.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 10 * 60 * 1000;

const attemptMap = new Map();

export function extractClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '';
}

export function assertAccountNotLocked(key) {
  const record = attemptMap.get(key);
  if (!record) return;

  if (record.lockedUntil && record.lockedUntil > Date.now()) {
    throw new ApiError(
      429,
      'Too many failed face verification attempts. Please wait or use password login.'
    );
  }
  if (record.lockedUntil && record.lockedUntil <= Date.now()) {
    attemptMap.delete(key);
  }
}

export function recordFailedVerification(key) {
  const now = Date.now();
  const prev = attemptMap.get(key) || { count: 0, lockedUntil: null };
  const nextCount = prev.count + 1;
  const lockedUntil =
    nextCount >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_WINDOW_MS : null;
  attemptMap.set(key, { count: nextCount, lockedUntil });
}

export function clearFailedVerifications(key) {
  attemptMap.delete(key);
}
