import mongoose from 'mongoose';
import Detection from '../models/Detection.js';
import { ApiError } from '../utils/ApiError.js';

const VALID_INTERVALS = new Set(['day', 'week', 'month']);
const REPORT_TYPE_TO_INTERVAL = {
  daily: 'day',
  weekly: 'week',
  monthly: 'month',
};

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Database is unavailable. Please ensure MongoDB is running.'
    );
  }
}

export function parseDateRange(startDateStr, endDateStr) {
  let start = null;
  let end = null;

  if (startDateStr) {
    start = new Date(startDateStr);
    if (Number.isNaN(start.getTime())) {
      throw new ApiError(400, 'Invalid startDate parameter.');
    }
  }

  if (endDateStr) {
    end = new Date(endDateStr);
    if (Number.isNaN(end.getTime())) {
      throw new ApiError(400, 'Invalid endDate parameter.');
    }
  }

  if (start && end && start.getTime() > end.getTime()) {
    throw new ApiError(400, 'startDate cannot be after endDate.');
  }

  const nowEndOfDay = new Date();
  nowEndOfDay.setHours(23, 59, 59, 999);
  if (start && start.getTime() > nowEndOfDay.getTime()) {
    throw new ApiError(400, 'startDate cannot be in the future.');
  }

  let previousStart = null;
  let previousEnd = null;
  if (start && end) {
    const durationMs = Math.max(1, end.getTime() - start.getTime());
    previousEnd = new Date(start.getTime() - 1);
    previousStart = new Date(previousEnd.getTime() - durationMs);
  }

  return { start, end, previousStart, previousEnd };
}

function buildMatchStage(userId, start, end) {
  const match = {
    user: new mongoose.Types.ObjectId(userId),
  };
  if (start || end) {
    match.createdAt = {};
    if (start) match.createdAt.$gte = start;
    if (end) match.createdAt.$lte = end;
  }
  return match;
}

async function aggregateSummaryForMatch(matchStage) {
  const [row] = await Detection.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalDetections: { $sum: 1 },
        totalFacesDetected: { $sum: '$faceCount' },
        imageDetections: {
          $sum: { $cond: [{ $eq: ['$detectionType', 'image'] }, 1, 0] },
        },
        liveSessions: {
          $sum: { $cond: [{ $eq: ['$detectionType', 'live'] }, 1, 0] },
        },
        averageProcessingTime: { $avg: '$processingTime' },
        minimumProcessingTime: { $min: '$processingTime' },
        maximumProcessingTime: { $max: '$processingTime' },
        highestFaceCount: { $max: '$faceCount' },
        validConfidenceSum: {
          $sum: {
            $cond: [{ $gt: ['$confidenceAverage', 0] }, '$confidenceAverage', 0],
          },
        },
        validConfidenceCount: {
          $sum: {
            $cond: [{ $gt: ['$confidenceAverage', 0] }, 1, 0],
          },
        },
      },
    },
  ]);

  if (!row) {
    return {
      totalDetections: 0,
      totalFacesDetected: 0,
      imageDetections: 0,
      liveSessions: 0,
      averageFacesPerDetection: 0,
      averageProcessingTime: 0,
      minimumProcessingTime: 0,
      maximumProcessingTime: 0,
      highestFaceCount: 0,
      averageConfidence: null,
    };
  }

  const avgFaces =
    row.totalDetections > 0
      ? Number((row.totalFacesDetected / row.totalDetections).toFixed(2))
      : 0;
  const avgConfidence =
    row.validConfidenceCount > 0
      ? Number((row.validConfidenceSum / row.validConfidenceCount).toFixed(2))
      : null;

  return {
    totalDetections: row.totalDetections,
    totalFacesDetected: row.totalFacesDetected,
    imageDetections: row.imageDetections,
    liveSessions: row.liveSessions,
    averageFacesPerDetection: avgFaces,
    averageProcessingTime: Math.round(row.averageProcessingTime || 0),
    minimumProcessingTime: Math.round(row.minimumProcessingTime || 0),
    maximumProcessingTime: Math.round(row.maximumProcessingTime || 0),
    highestFaceCount: row.highestFaceCount || 0,
    averageConfidence: avgConfidence,
  };
}

function calcPctChange(currentVal, prevVal) {
  if (!prevVal || prevVal === 0) return null;
  return Number((((currentVal - prevVal) / prevVal) * 100).toFixed(1));
}

export async function getAnalyticsSummary(userId, query = {}) {
  ensureDbConnected();
  const { start, end, previousStart, previousEnd } = parseDateRange(
    query.startDate,
    query.endDate
  );

  const currentPeriod = await aggregateSummaryForMatch(
    buildMatchStage(userId, start, end)
  );

  let comparison = null;
  if (previousStart && previousEnd) {
    const previousPeriod = await aggregateSummaryForMatch(
      buildMatchStage(userId, previousStart, previousEnd)
    );
    const hasPreviousData = previousPeriod.totalDetections > 0;
    comparison = {
      currentPeriod,
      previousPeriod,
      hasPreviousData,
      percentageChange: hasPreviousData
        ? {
            totalDetections: calcPctChange(
              currentPeriod.totalDetections,
              previousPeriod.totalDetections
            ),
            totalFacesDetected: calcPctChange(
              currentPeriod.totalFacesDetected,
              previousPeriod.totalFacesDetected
            ),
            imageDetections: calcPctChange(
              currentPeriod.imageDetections,
              previousPeriod.imageDetections
            ),
            liveSessions: calcPctChange(
              currentPeriod.liveSessions,
              previousPeriod.liveSessions
            ),
            averageFacesPerDetection: calcPctChange(
              currentPeriod.averageFacesPerDetection,
              previousPeriod.averageFacesPerDetection
            ),
            averageProcessingTime: calcPctChange(
              currentPeriod.averageProcessingTime,
              previousPeriod.averageProcessingTime
            ),
          }
        : null,
    };
  }

  return {
    ...currentPeriod,
    comparison,
  };
}

function getPeriodFormat(interval) {
  if (interval === 'month') return '%Y-%m';
  if (interval === 'week') return '%G-W%V';
  return '%Y-%m-%d';
}

export async function getAnalyticsTrends(userId, query = {}) {
  ensureDbConnected();
  const interval = VALID_INTERVALS.has(query.interval) ? query.interval : 'day';
  if (query.interval && !VALID_INTERVALS.has(query.interval)) {
    throw new ApiError(400, 'interval must be one of: day, week, month.');
  }

  const { start, end } = parseDateRange(query.startDate, query.endDate);
  const matchStage = buildMatchStage(userId, start, end);
  const format = getPeriodFormat(interval);

  const rows = await Detection.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { $dateToString: { format, date: '$createdAt' } },
        totalDetections: { $sum: 1 },
        totalFacesDetected: { $sum: '$faceCount' },
        imageDetections: {
          $sum: { $cond: [{ $eq: ['$detectionType', 'image'] }, 1, 0] },
        },
        liveSessions: {
          $sum: { $cond: [{ $eq: ['$detectionType', 'live'] }, 1, 0] },
        },
        averageProcessingTime: { $avg: '$processingTime' },
        minimumProcessingTime: { $min: '$processingTime' },
        maximumProcessingTime: { $max: '$processingTime' },
        highestFaceCount: { $max: '$faceCount' },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        period: '$_id',
        totalDetections: 1,
        totalFacesDetected: 1,
        imageDetections: 1,
        liveSessions: 1,
        averageProcessingTime: { $round: ['$averageProcessingTime', 0] },
        minimumProcessingTime: { $round: ['$minimumProcessingTime', 0] },
        maximumProcessingTime: { $round: ['$maximumProcessingTime', 0] },
        highestFaceCount: 1,
      },
    },
  ]);

  return { interval, trends: rows };
}

export async function getAnalyticsDistribution(userId, query = {}) {
  ensureDbConnected();
  const { start, end } = parseDateRange(query.startDate, query.endDate);
  const summary = await aggregateSummaryForMatch(
    buildMatchStage(userId, start, end)
  );

  const total = summary.totalDetections;
  const imagePct =
    total > 0 ? Number(((summary.imageDetections / total) * 100).toFixed(1)) : 0;
  const livePct =
    total > 0 ? Number(((summary.liveSessions / total) * 100).toFixed(1)) : 0;

  return {
    imageDetections: summary.imageDetections,
    liveSessions: summary.liveSessions,
    totalDetections: total,
    percentages: {
      image: imagePct,
      live: livePct,
    },
  };
}

export async function getAnalyticsPerformance(userId, query = {}) {
  ensureDbConnected();
  const interval = VALID_INTERVALS.has(query.interval) ? query.interval : 'day';
  const { start, end } = parseDateRange(query.startDate, query.endDate);
  const summary = await aggregateSummaryForMatch(
    buildMatchStage(userId, start, end)
  );
  const { trends } = await getAnalyticsTrends(userId, {
    startDate: query.startDate,
    endDate: query.endDate,
    interval,
  });

  return {
    averageProcessingTime: summary.averageProcessingTime,
    minimumProcessingTime: summary.minimumProcessingTime,
    maximumProcessingTime: summary.maximumProcessingTime,
    averageFacesPerDetection: summary.averageFacesPerDetection,
    highestFaceCount: summary.highestFaceCount,
    averageConfidence: summary.averageConfidence,
    processingTimeTrend: trends.map((t) => ({
      period: t.period,
      averageProcessingTime: t.averageProcessingTime,
      minimumProcessingTime: t.minimumProcessingTime,
      maximumProcessingTime: t.maximumProcessingTime,
    })),
  };
}

export async function getAnalyticsReport(userId, query = {}) {
  ensureDbConnected();
  const reportType = query.type || 'daily';
  const interval = REPORT_TYPE_TO_INTERVAL[reportType];
  if (!interval) {
    throw new ApiError(400, 'Report type must be one of: daily, weekly, monthly.');
  }

  const [summaryData, distribution, performance, trendsData] = await Promise.all([
    getAnalyticsSummary(userId, query),
    getAnalyticsDistribution(userId, query),
    getAnalyticsPerformance(userId, { ...query, interval }),
    getAnalyticsTrends(userId, { ...query, interval }),
  ]);

  return {
    reportType,
    dateRange: {
      startDate: query.startDate || null,
      endDate: query.endDate || null,
    },
    summary: summaryData,
    distribution,
    performance,
    rows: trendsData.trends,
  };
}
