import { api, REFRESH_TOKEN_STORAGE_KEY } from './api.js';

function extractAuthError(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    fallback
  );
}

export async function registerUser({ name, email, password }) {
  try {
    const { data } = await api.post('/v1/auth/register', {
      name,
      email,
      password,
    });
    return data.data;
  } catch (error) {
    throw new Error(extractAuthError(error, 'Registration failed.'));
  }
}

export async function loginUser({ email, password }) {
  try {
    const { data } = await api.post('/v1/auth/login', { email, password });
    return data.data;
  } catch (error) {
    throw new Error(extractAuthError(error, 'Login failed.'));
  }
}

export async function fetchCurrentUser() {
  try {
    const { data } = await api.get('/v1/auth/me');
    return data.data.user;
  } catch (error) {
    throw new Error(extractAuthError(error, 'Failed to fetch user profile.'));
  }
}

export async function updateProfile({ name, profileImage }) {
  try {
    const { data } = await api.put('/v1/auth/profile', {
      name,
      profileImage,
    });
    return data.data.user;
  } catch (error) {
    throw new Error(extractAuthError(error, 'Failed to update profile.'));
  }
}

export async function changePassword({ currentPassword, newPassword }) {
  try {
    const { data } = await api.put('/v1/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return data;
  } catch (error) {
    throw new Error(extractAuthError(error, 'Failed to change password.'));
  }
}

export async function logoutUser() {
  try {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
    await api.post('/v1/auth/logout', refreshToken ? { refreshToken } : {});
  } catch {
    // Ignore network errors on client-side token cleanup
  }
}
