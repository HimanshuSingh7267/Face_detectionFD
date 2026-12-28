import { api } from './api.js';

function extractError(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    fallback
  );
}

export async function fetchDetections(params = {}) {
  try {
    const { data } = await api.get('/v1/detections', { params });
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to fetch detection history.'));
  }
}

export async function fetchDetectionById(id) {
  try {
    const { data } = await api.get(`/v1/detections/${id}`);
    return data.data.detection;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to load detection details.'));
  }
}

export async function saveLiveSessionApi(payload) {
  try {
    const { data } = await api.post('/v1/detections/live-session', payload);
    return data.data.detection;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to save live detection session.'));
  }
}

export async function deleteDetectionById(id) {
  try {
    await api.delete(`/v1/detections/${id}`);
    return true;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to delete detection record.'));
  }
}

export async function clearAllDetections() {
  try {
    const { data } = await api.delete('/v1/detections');
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to clear detection history.'));
  }
}
