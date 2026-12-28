import path from 'path';
import multer from 'multer';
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
        'Unsupported image format. Only JPG, JPEG, PNG, and WEBP images are allowed.'
      )
    );
  }
  return cb(null, true);
}

export const uploadSingleImage = multer({
  storage,
  limits: {
    fileSize: env.maxImageSizeBytes,
  },
  fileFilter,
}).single('file');
