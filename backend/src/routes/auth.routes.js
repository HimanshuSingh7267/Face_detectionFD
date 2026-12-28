import { Router } from 'express';
import {
  changePasswordController,
  getMeController,
  loginController,
  logoutController,
  refreshTokenController,
  registerController,
  updateProfileController,
} from '../controllers/auth.controller.js';
import { faceLoginController } from '../controllers/faceVerification.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import {
  faceLoginLimiter,
  uploadVerificationFrames,
  validateVerificationFrames,
} from '../middlewares/faceVerification.middleware.js';
import {
  validateChangePassword,
  validateLogin,
  validateRegister,
  validateUpdateProfile,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validateRegister, registerController);
router.post('/login', validateLogin, loginController);
router.post('/refresh', refreshTokenController);
router.post(
  '/face-login',
  faceLoginLimiter,
  uploadVerificationFrames,
  validateVerificationFrames,
  faceLoginController
);
router.get('/me', protect, getMeController);
router.put('/profile', protect, validateUpdateProfile, updateProfileController);
router.put('/change-password', protect, validateChangePassword, changePasswordController);
router.post('/logout', protect, logoutController);

export default router;
