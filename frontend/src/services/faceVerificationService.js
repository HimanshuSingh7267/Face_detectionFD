import { api } from './api.js';

function extractError(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    fallback
  );
}

export async function getFaceAuthStatus() {
  try {
    const { data } = await api.get('/v1/face-auth/status');
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to load face verification status.'));
  }
}

export async function grantFaceAuthConsent() {
  try {
    const { data } = await api.post('/v1/face-auth/consent');
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to grant face verification consent.'));
  }
}

export async function withdrawFaceAuthConsent() {
  try {
    const { data } = await api.delete('/v1/face-auth/consent');
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to withdraw face verification consent.'));
  }
}

export async function startVerificationChallenge({ email } = {}) {
  try {
    const { data } = await api.post('/v1/face-auth/challenge', email ? { email } : {});
    return data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to create verification challenge.'));
  }
}

export async function verifyFace({ challengeId, frames }) {
  const formData = new FormData();
  formData.append('challengeId', challengeId);
  frames.forEach((blob, idx) => {
    formData.append('frames', blob, `frame_${idx + 1}.jpg`);
  });

  try {
    const { data } = await api.post('/v1/face-auth/verify', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Face verification failed.'));
  }
}

export async function faceLogin({ email, challengeId, frames }) {
  const formData = new FormData();
  formData.append('email', email);
  formData.append('challengeId', challengeId);
  frames.forEach((blob, idx) => {
    formData.append('frames', blob, `frame_${idx + 1}.jpg`);
  });

  try {
    const { data } = await api.post('/v1/auth/face-login', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data;
  } catch (error) {
    throw new Error(
      extractError(
        error,
        'Face verification failed. Please try again or sign in with your password.'
      )
    );
  }
}
