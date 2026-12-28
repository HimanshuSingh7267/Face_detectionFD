import path from 'path';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimeOk = ALLOWED_MIME_TYPES.has(file.mimetype);
  const extOk = !ext || ALLOWED_EXTENSIONS.has(ext);
  if (!mimeOk || !extOk) {
    return cb(
      new ApiError(
        415,
        'Unsupported image format. Only JPG, JPEG, PNG, and WEBP frames are allowed.'
      )
    );
  }
  return cb(null, true);
}

export const uploadVerificationFrames = multer({
  storage,
  limits: {
    fileSize: env.maxImageSizeBytes,
    files: 5,
  },
  fileFilter,
}).array('frames', 5);

export function validateVerificationFrames(req, _res, next) {
  const files = req.files || [];
  if (!Array.isArray(files) || files.length === 0) {
    return next(
      new ApiError(400, 'At least one captured frame is required under field "frames".')
    );
  }
  for (const file of files) {
    if (!file.buffer || file.buffer.length === 0) {
      return next(new ApiError(400, 'Uploaded frame buffer is empty.'));
    }
  }
  return next();
}

export const faceChallengeLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many verification challenge requests. Please wait a moment.',
  },
});

export const faceLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many face login attempts. Please use password login or try later.',
  },
});
