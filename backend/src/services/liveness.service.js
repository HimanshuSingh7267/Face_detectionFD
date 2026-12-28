import axios from 'axios';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const livenessClient = axios.create({
  baseURL: env.aiServiceUrl,
  timeout: env.aiRequestTimeout,
});

export async function forwardLivenessAnalysis(files, challengeType) {
  const formData = new FormData();
  for (const file of files) {
    const blob = new Blob([file.buffer], {
      type: file.mimetype || 'image/jpeg',
    });
    formData.append('frames', blob, file.originalname || 'frame.jpg');
  }
  formData.append('challengeType', challengeType || 'center_steady');

  try {
    const { data } = await livenessClient.post('/api/v1/liveness/analyze', formData);
    return data;
  } catch (error) {
    if (error.response) {
      const detail =
        error.response.data?.detail ||
        error.response.data?.message ||
        'Liveness analysis failed.';
      throw new ApiError(error.response.status, String(detail));
    }
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      throw new ApiError(504, 'AI liveness service timed out.');
    }
    throw new ApiError(503, 'AI liveness service is currently unavailable.');
  }
}
