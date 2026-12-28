import { ApiError } from '../utils/ApiError.js';

export function validateUploadedImage(req, _res, next) {
  if (!req.file) {
    return next(new ApiError(400, 'Image file is required under form field "file".'));
  }

  if (!req.file.buffer || req.file.buffer.length === 0) {
    return next(new ApiError(400, 'Uploaded image file is empty.'));
  }

  return next();
}
