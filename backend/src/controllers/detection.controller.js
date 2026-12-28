import {
  detectAnnotatedImage,
  detectFrame,
  detectImage,
} from '../services/detection.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function detectImageController(req, res, next) {
  try {
    const result = await detectImage(req.file, req.user?._id);
    return ApiResponse.success(res, 200, result.message, result.data);
  } catch (error) {
    return next(error);
  }
}

export async function detectAnnotatedImageController(req, res, next) {
  try {
    const { buffer, contentType, faceCount, processingTimeMs } =
      await detectAnnotatedImage(req.file);

    res.set({
      'Content-Type': contentType,
      'Content-Disposition': 'inline; filename="annotated.jpg"',
      'X-Face-Count': faceCount,
      'X-Processing-Time-Ms': processingTimeMs,
    });
    return res.status(200).send(buffer);
  } catch (error) {
    return next(error);
  }
}

export async function detectFrameController(req, res, next) {
  try {
    const result = await detectFrame(req.file);
    return ApiResponse.success(
      res,
      200,
      result?.message || 'Frame detection completed successfully',
      result?.data ?? result
    );
  } catch (error) {
    return next(error);
  }
}
