import { Router } from 'express';
import {
  clearDetectionsController,
  deleteDetectionController,
  getDetectionByIdController,
  getDetectionsController,
  getDetectionStatsController,
  saveLiveSessionController,
} from '../controllers/history.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/detections', protect, getDetectionsController);
router.get('/detections/stats', protect, getDetectionStatsController);
router.post('/detections/live-session', protect, saveLiveSessionController);
router.get('/detections/:id', protect, getDetectionByIdController);
router.delete('/detections/:id', protect, deleteDetectionController);
router.delete('/detections', protect, clearDetectionsController);

export default router;
