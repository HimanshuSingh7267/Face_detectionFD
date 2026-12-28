import { api } from './api.js';

function parseFilenameFromHeader(headerValue, fallbackName) {
  if (!headerValue) return fallbackName;
  const match = headerValue.match(/filename="?([^"]+)"?/i);
  return match?.[1] || fallbackName;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadReport(endpoint, ext, { type = 'daily', startDate, endDate }) {
  try {
    const response = await api.get(endpoint, {
      params: {
        type,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      },
      responseType: 'blob',
    });

    const fallback = `facevision-${type}-report.${ext}`;
    const filename = parseFilenameFromHeader(
      response.headers['content-disposition'],
      fallback
    );
    triggerBlobDownload(response.data, filename);
    return filename;
  } catch (error) {
    if (error?.response?.status === 401) {
      throw new Error('Session expired. Please log in again to export reports.');
    }
    throw new Error(
      error?.response?.data?.message || `Failed to export ${ext.toUpperCase()} report.`
    );
  }
}

export function exportCSV(options) {
  return downloadReport('/v1/analytics/export/csv', 'csv', options);
}

export function exportPDF(options) {
  return downloadReport('/v1/analytics/export/pdf', 'pdf', options);
}
