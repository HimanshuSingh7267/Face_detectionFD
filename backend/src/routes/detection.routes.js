import { Router } from 'express';
import {
  detectAnnotatedImageController,
  detectFrameController,
  detectImageController,
} from '../controllers/detection.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { uploadSingleImage } from '../middlewares/upload.middleware.js';
import { validateUploadedImage } from '../middlewares/validation.middleware.js';

const router = Router();

const imageHandlers = [
  protect,
  uploadSingleImage,
  validateUploadedImage,
  detectImageController,
];

const annotatedHandlers = [
  protect,
  uploadSingleImage,
  validateUploadedImage,
  detectAnnotatedImageController,
];

const frameHandlers = [
  protect,
  uploadSingleImage,
  validateUploadedImage,
  detectFrameController,
];

router.post('/detect/image', ...imageHandlers);
router.post('/detection/image', ...imageHandlers);

router.post('/detect/image/annotated', ...annotatedHandlers);
router.post('/detection/image/annotated', ...annotatedHandlers);

router.post('/detect/frame', ...frameHandlers);
router.post('/detection/frame', ...frameHandlers);

export default router;
