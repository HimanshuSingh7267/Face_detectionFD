import axios from 'axios';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const aiClient = axios.create({
  baseURL: env.aiServiceUrl,
  timeout: env.aiRequestTimeout,
});

function buildImageFormData(file) {
  const formData = new FormData();
  const blob = new Blob([file.buffer], {
    type: file.mimetype || 'image/jpeg',
  });
  formData.append('file', blob, file.originalname || 'image.jpg');
  return formData;
}

function handleAiServiceError(error, contextMessage) {
  if (error.response) {
    let detail =
      error.response.data?.detail ||
      error.response.data?.message ||
      contextMessage;

    if (Buffer.isBuffer(error.response.data)) {
      try {
        const parsed = JSON.parse(error.response.data.toString('utf8'));
        detail = parsed.detail || parsed.message || detail;
      } catch {
        // Ignore non-JSON buffer errors
      }
    }

    throw new ApiError(error.response.status, String(detail));
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    throw new ApiError(
      504,
      'AI detection service timed out while processing the request.'
    );
  }

  if (
    error.code === 'ECONNREFUSED' ||
    error.code === 'ENOTFOUND' ||
    error.code === 'ERR_NETWORK'
  ) {
    throw new ApiError(
      503,
      'AI detection service is currently unavailable. Please try again shortly.'
    );
  }

  throw new ApiError(502, contextMessage);
}

export async function checkAiHealth() {
  try {
    const { data } = await aiClient.get('/health', { timeout: 5000 });
    return data;
  } catch (error) {
    handleAiServiceError(error, 'Unable to reach AI detection service health endpoint.');
  }
}

export async function forwardImageDetection(file) {
  try {
    const formData = buildImageFormData(file);
    const { data } = await aiClient.post('/api/v1/detect/image', formData);
    return data;
  } catch (error) {
    handleAiServiceError(error, 'Failed to process image detection via AI service.');
  }
}

export async function forwardAnnotatedImage(file) {
  try {
    const formData = buildImageFormData(file);
    const response = await aiClient.post('/api/v1/detect/image/annotated', formData, {
      responseType: 'arraybuffer',
    });
    return {
      buffer: Buffer.from(response.data),
      contentType: response.headers['content-type'] || 'image/jpeg',
      faceCount: response.headers['x-face-count'] || '0',
      processingTimeMs: response.headers['x-processing-time-ms'] || '0',
    };
  } catch (error) {
    handleAiServiceError(error, 'Failed to generate annotated image via AI service.');
  }
}

export async function forwardFrameDetection(file) {
  try {
    const formData = buildImageFormData(file);
    const { data } = await aiClient.post('/api/v1/detect/frame', formData);
    return data;
  } catch (error) {
    handleAiServiceError(error, 'Failed to process webcam frame via AI service.');
  }
}

export async function forwardFaceEmbedding(file) {
  try {
    const formData = buildImageFormData(file);
    const { data } = await aiClient.post('/api/v1/recognition/embed', formData);
    return data;
  } catch (error) {
    handleAiServiceError(error, 'Failed to extract face embedding via AI service.');
  }
}
