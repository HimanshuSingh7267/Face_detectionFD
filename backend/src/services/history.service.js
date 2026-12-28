import mongoose from 'mongoose';
import Detection from '../models/Detection.js';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_SORT_FIELDS = new Set([
  'createdAt',
  'faceCount',
  'processingTime',
  'confidenceAverage',
]);

function ensureDbConnected() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      'Database is unavailable. Please ensure MongoDB is running.'
    );
  }
}

function computeConfidenceAverage(faces = []) {
  if (!Array.isArray(faces) || faces.length === 0) return 0;
  const total = faces.reduce((sum, f) => sum + Number(f.confidence || 0), 0);
  return Number((total / faces.length).toFixed(2));
}

export async function saveImageDetection({ userId, sourceName, resultData }) {
  if (mongoose.connection.readyState !== 1 || !userId) {
    return null;
  }

  const faces = Array.isArray(resultData?.faces) ? resultData.faces : [];
  const doc = await Detection.create({
    user: userId,
    detectionType: 'image',
    sourceName: sourceName || 'Uploaded Image',
    faceCount: Number(resultData?.faceCount ?? faces.length),
    faces,
    imageWidth: Number(resultData?.imageWidth ?? 0),
    imageHeight: Number(resultData?.imageHeight ?? 0),
    processingTime: Number(resultData?.processingTime ?? 0),
    confidenceAverage: computeConfidenceAverage(faces),
    status: 'success',
  });

  return doc.toJSON();
}

export async function saveLiveSession({ userId, payload }) {
  ensureDbConnected();

  const startedAt = payload.startedAt ? new Date(payload.startedAt) : new Date();
  const endedAt = payload.endedAt ? new Date(payload.endedAt) : new Date();
  const durationMs = Math.max(0, endedAt.getTime() - startedAt.getTime());

  const totalFramesProcessed = Math.max(0, Number(payload.totalFramesProcessed || 0));
  const totalFacesDetected = Math.max(0, Number(payload.totalFacesDetected || 0));
  const peakFaceCount = Math.max(0, Number(payload.peakFaceCount || 0));
  const averageConfidence = Math.min(
    1,
    Math.max(0, Number(payload.averageConfidence || 0))
  );
  const averageProcessingTime = Math.max(
    0,
    Number(payload.averageProcessingTime || 0)
  );
  const sessionStatus =
    payload.sessionStatus === 'interrupted' ? 'interrupted' : 'completed';

  const doc = await Detection.create({
    user: userId,
    detectionType: 'live',
    sourceName:
      payload.sourceName || `Webcam Session (${totalFramesProcessed} frames)`,
    faceCount: peakFaceCount,
    faces: [],
    imageWidth: Number(payload.imageWidth || 0),
    imageHeight: Number(payload.imageHeight || 0),
    processingTime: Math.round(averageProcessingTime),
    confidenceAverage: Number(averageConfidence.toFixed(2)),
    status: 'success',
    sessionStats: {
      startedAt,
      endedAt,
      durationMs,
      totalFramesProcessed,
      totalFacesDetected,
      peakFaceCount,
      sessionStatus,
    },
  });

  return doc.toJSON();
}

export async function listUserDetections(userId, query = {}) {
  ensureDbConnected();

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { user: new mongoose.Types.ObjectId(userId) };
  if (query.type === 'image' || query.type === 'live') {
    filter.detectionType = query.type;
  }
  if (query.status === 'success' || query.status === 'failed') {
    filter.status = query.status;
  }
  if (query.search && typeof query.search === 'string' && query.search.trim()) {
    const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.sourceName = { $regex: escaped, $options: 'i' };
  }

  const sortField = ALLOWED_SORT_FIELDS.has(query.sortBy)
    ? query.sortBy
    : 'createdAt';
  const sortOrder = query.order === 'asc' ? 1 : -1;

  const [items, total, agg] = await Promise.all([
    Detection.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .lean(),
    Detection.countDocuments(filter),
    Detection.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: 1 },
          totalFaces: { $sum: '$faceCount' },
          lastDetectionTime: { $max: '$createdAt' },
        },
      },
    ]),
  ]);

  const summaryRow = agg[0] || {
    totalSessions: 0,
    totalFaces: 0,
    lastDetectionTime: null,
  };
  const avgFaces =
    summaryRow.totalSessions > 0
      ? Number((summaryRow.totalFaces / summaryRow.totalSessions).toFixed(1))
      : 0;

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    summary: {
      totalSessions: summaryRow.totalSessions,
      totalFaces: summaryRow.totalFaces,
      avgFaces,
      lastDetectionTime: summaryRow.lastDetectionTime,
    },
  };
}

export async function getUserDetectionById(userId, detectionId) {
  ensureDbConnected();
  if (!mongoose.Types.ObjectId.isValid(detectionId)) {
    throw new ApiError(400, 'Invalid detection record ID.');
  }

  const doc = await Detection.findOne({ _id: detectionId, user: userId }).lean();
  if (!doc) {
    throw new ApiError(404, 'Detection record not found.');
  }
  return doc;
}

export async function deleteUserDetectionById(userId, detectionId) {
  ensureDbConnected();
  if (!mongoose.Types.ObjectId.isValid(detectionId)) {
    throw new ApiError(400, 'Invalid detection record ID.');
  }

  const deleted = await Detection.findOneAndDelete({
    _id: detectionId,
    user: userId,
  }).lean();
  if (!deleted) {
    throw new ApiError(404, 'Detection record not found.');
  }
  return deleted;
}

export async function clearUserDetections(userId) {
  ensureDbConnected();
  const result = await Detection.deleteMany({ user: userId });
  return { deletedCount: result.deletedCount || 0 };
}
