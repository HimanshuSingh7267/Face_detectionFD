import { Router } from 'express';
import {
  deleteFaceRegistrationController,
  getFaceRegistrationStatusController,
  registerFaceController,
} from '../controllers/faceRegistration.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { uploadSingleImage } from '../middlewares/upload.middleware.js';
import { validateUploadedImage } from '../middlewares/validation.middleware.js';

const router = Router();

router.use(protect);

router.get('/status', getFaceRegistrationStatusController);
router.post(
  '/register',
  uploadSingleImage,
  validateUploadedImage,
  registerFaceController
);
router.delete('/', deleteFaceRegistrationController);

export default router;
