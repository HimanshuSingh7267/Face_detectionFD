import { Router } from 'express';
import {
  exportCsvController,
  exportPdfController,
  getDistributionController,
  getPerformanceController,
  getReportController,
  getSummaryController,
  getTrendsController,
} from '../controllers/analytics.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/analytics/summary', protect, getSummaryController);
router.get('/analytics/trends', protect, getTrendsController);
router.get('/analytics/distribution', protect, getDistributionController);
router.get('/analytics/performance', protect, getPerformanceController);
router.get('/analytics/report', protect, getReportController);
router.get('/analytics/export/csv', protect, exportCsvController);
router.get('/analytics/export/pdf', protect, exportPdfController);

export default router;
