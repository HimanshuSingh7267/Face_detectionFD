import { Router } from 'express';
import {
  changePasswordController,
  getMeController,
  updateProfileController,
} from '../controllers/auth.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import {
  validateChangePassword,
  validateUpdateProfile,
} from '../validators/auth.validator.js';

const router = Router();

router.use(protect);

router.get('/me', getMeController);
router.patch('/me', validateUpdateProfile, updateProfileController);
router.put('/me', validateUpdateProfile, updateProfileController);
router.patch('/me/password', validateChangePassword, changePasswordController);
router.put('/me/password', validateChangePassword, changePasswordController);

export default router;
