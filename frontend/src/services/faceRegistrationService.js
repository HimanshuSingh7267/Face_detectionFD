import { api } from './api.js';

function extractError(error, fallback) {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    fallback;
  const err = new Error(message);
  err.details = error?.response?.data?.details || null;
  err.status = error?.response?.status || null;
  return err;
}

export async function getFaceRegistrationStatus() {
  try {
    const { data } = await api.get('/v1/face-registration/status');
    return data.data;
  } catch (error) {
    throw extractError(error, 'Failed to check face registration status.');
  }
}

export async function registerFace({ imageFile, consentAccepted }) {
  const formData = new FormData();
  formData.append('file', imageFile, imageFile.name || 'face-capture.jpg');
  formData.append('consentAccepted', String(Boolean(consentAccepted)));

  try {
    const { data } = await api.post('/v1/face-registration/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  } catch (error) {
    throw extractError(error, 'Face registration failed.');
  }
}

export async function deleteFaceRegistration() {
  try {
    const { data } = await api.delete('/v1/face-registration');
    return data.data;
  } catch (error) {
    throw extractError(error, 'Failed to remove face registration.');
  }
}
