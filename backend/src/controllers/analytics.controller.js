import {
  getAnalyticsDistribution,
  getAnalyticsPerformance,
  getAnalyticsReport,
  getAnalyticsSummary,
  getAnalyticsTrends,
} from '../services/analytics.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  buildReportFilename,
  generateCsvReport,
  generatePdfReport,
} from '../utils/reportGenerator.js';

export async function getSummaryController(req, res, next) {
  try {
    const data = await getAnalyticsSummary(req.user._id, req.query);
    return ApiResponse.success(res, 200, 'Analytics summary retrieved.', data);
  } catch (error) {
    return next(error);
  }
}

export async function getTrendsController(req, res, next) {
  try {
    const data = await getAnalyticsTrends(req.user._id, req.query);
    return ApiResponse.success(res, 200, 'Analytics trends retrieved.', data);
  } catch (error) {
    return next(error);
  }
}

export async function getDistributionController(req, res, next) {
  try {
    const data = await getAnalyticsDistribution(req.user._id, req.query);
    return ApiResponse.success(res, 200, 'Analytics distribution retrieved.', data);
  } catch (error) {
    return next(error);
  }
}

export async function getPerformanceController(req, res, next) {
  try {
    const data = await getAnalyticsPerformance(req.user._id, req.query);
    return ApiResponse.success(res, 200, 'Performance analytics retrieved.', data);
  } catch (error) {
    return next(error);
  }
}

export async function getReportController(req, res, next) {
  try {
    const data = await getAnalyticsReport(req.user._id, req.query);
    return ApiResponse.success(res, 200, 'Report data retrieved.', data);
  } catch (error) {
    return next(error);
  }
}

export async function exportCsvController(req, res, next) {
  try {
    const report = await getAnalyticsReport(req.user._id, req.query);
    const csv = generateCsvReport({
      reportType: report.reportType,
      startDate: report.dateRange.startDate,
      endDate: report.dateRange.endDate,
      rows: report.rows,
      summary: report.summary,
    });
    const filename = buildReportFilename(
      report.reportType,
      'csv',
      report.dateRange.startDate,
      report.dateRange.endDate
    );

    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
}

export async function exportPdfController(req, res, next) {
  try {
    const report = await getAnalyticsReport(req.user._id, req.query);
    const pdfBuffer = await generatePdfReport({
      reportType: report.reportType,
      startDate: report.dateRange.startDate,
      endDate: report.dateRange.endDate,
      summary: report.summary,
      distribution: report.distribution,
      performance: report.performance,
      rows: report.rows,
      user: req.user,
    });
    const filename = buildReportFilename(
      report.reportType,
      'pdf',
      report.dateRange.startDate,
      report.dateRange.endDate
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    return res.status(200).send(pdfBuffer);
  } catch (error) {
    return next(error);
  }
}
