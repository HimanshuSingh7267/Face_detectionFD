import { api } from './api.js';

function extractError(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    fallback
  );
}

export async function fetchAnalyticsSummary(params = {}) {
  try {
    const { data } = await api.get('/v1/analytics/summary', { params });
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to load analytics summary.'));
  }
}

export async function fetchAnalyticsTrends(params = {}) {
  try {
    const { data } = await api.get('/v1/analytics/trends', { params });
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to load detection trends.'));
  }
}

export async function fetchAnalyticsDistribution(params = {}) {
  try {
    const { data } = await api.get('/v1/analytics/distribution', { params });
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to load detection distribution.'));
  }
}

export async function fetchAnalyticsPerformance(params = {}) {
  try {
    const { data } = await api.get('/v1/analytics/performance', { params });
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to load performance analytics.'));
  }
}

export async function fetchAnalyticsReport(params = {}) {
  try {
    const { data } = await api.get('/v1/analytics/report', { params });
    return data.data;
  } catch (error) {
    throw new Error(extractError(error, 'Failed to load report data.'));
  }
}
