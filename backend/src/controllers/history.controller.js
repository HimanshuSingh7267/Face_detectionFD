import { getAnalyticsSummary } from '../services/analytics.service.js';
import {
  clearUserDetections,
  deleteUserDetectionById,
  getUserDetectionById,
  listUserDetections,
  saveLiveSession,
} from '../services/history.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getDetectionStatsController(req, res, next) {
  try {
    const stats = await getAnalyticsSummary(req.user._id, req.query);
    return ApiResponse.success(
      res,
      200,
      'Detection statistics retrieved successfully.',
      stats
    );
  } catch (error) {
    return next(error);
  }
}

export async function getDetectionsController(req, res, next) {
  try {
    const result = await listUserDetections(req.user._id, req.query);
    return ApiResponse.success(
      res,
      200,
      'Detection history retrieved successfully.',
      result
    );
  } catch (error) {
    return next(error);
  }
}

export async function getDetectionByIdController(req, res, next) {
  try {
    const detection = await getUserDetectionById(req.user._id, req.params.id);
    return ApiResponse.success(
      res,
      200,
      'Detection record retrieved successfully.',
      { detection }
    );
  } catch (error) {
    return next(error);
  }
}

export async function saveLiveSessionController(req, res, next) {
  try {
    const detection = await saveLiveSession({
      userId: req.user._id,
      payload: req.body || {},
    });
    return ApiResponse.success(
      res,
      201,
      'Live detection session saved successfully.',
      { detection }
    );
  } catch (error) {
    return next(error);
  }
}

export async function deleteDetectionController(req, res, next) {
  try {
    await deleteUserDetectionById(req.user._id, req.params.id);
    return ApiResponse.success(
      res,
      200,
      'Detection record deleted successfully.'
    );
  } catch (error) {
    return next(error);
  }
}

export async function clearDetectionsController(req, res, next) {
  try {
    const result = await clearUserDetections(req.user._id);
    return ApiResponse.success(
      res,
      200,
      'Detection history cleared successfully.',
      result
    );
  } catch (error) {
    return next(error);
  }
}
