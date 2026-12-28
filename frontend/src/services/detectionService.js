import { api } from './api.js';

function extractApiError(error, fallbackMessage) {
  if (error?.name === 'CanceledError' || error?.code === 'ERR_CANCELED') {
    return null;
  }
  const detail = error?.response?.data?.message || error?.response?.data?.detail;
  if (detail) return String(detail);
  if (error?.code === 'ERR_NETWORK') {
    return 'Unable to reach the FaceVision Backend API. Ensure the backend is running on port 5000.';
  }
  return error?.message || fallbackMessage;
}

export async function detectFacesInImage(file) {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const { data } = await api.post('/detect/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  } catch (error) {
    throw new Error(extractApiError(error, 'Image face detection failed.'));
  }
}

export async function detectAnnotatedImage(file) {
  const formData = new FormData();
  formData.append('file', file);

  try {
    const response = await api.post('/detect/image/annotated', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data);
  } catch (error) {
    throw new Error(
      extractApiError(error, 'Failed to generate annotated detection image.')
    );
  }
}

export async function detectFacesInFrame(frameBlob, signal) {
  const formData = new FormData();
  formData.append('file', frameBlob, 'frame.jpg');

  try {
    const { data } = await api.post('/detect/frame', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      signal,
    });
    return data;
  } catch (error) {
    const message = extractApiError(error, 'Frame detection failed.');
    if (message === null) {
      return null;
    }
    throw new Error(message);
  }
}
