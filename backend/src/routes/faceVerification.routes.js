import { Router } from 'express';
import {
  createVerifyChallengeController,
  getFaceAuthStatusController,
  grantVerificationConsentController,
  verifyFaceController,
  withdrawVerificationConsentController,
} from '../controllers/faceVerification.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import {
  faceChallengeLimiter,
  uploadVerificationFrames,
  validateVerificationFrames,
} from '../middlewares/faceVerification.middleware.js';

const router = Router();

// Public pre-auth challenge endpoint (or authenticated if Bearer header is present)
router.post(
  '/challenge',
  faceChallengeLimiter,
  (req, res, next) => {
    if (req.headers.authorization?.startsWith('Bearer ')) {
      return protect(req, res, next);
    }
    return next();
  },
  createVerifyChallengeController
);

router.get('/status', protect, getFaceAuthStatusController);
router.post('/consent', protect, grantVerificationConsentController);
router.delete('/consent', protect, withdrawVerificationConsentController);

router.post(
  '/verify',
  protect,
  uploadVerificationFrames,
  validateVerificationFrames,
  verifyFaceController
);

export default router;
