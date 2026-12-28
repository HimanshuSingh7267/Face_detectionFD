export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7', label: 'Last 7 Days' },
  { id: 'last30', label: 'Last 30 Days' },
  { id: 'thisMonth', label: 'This Month' },
  { id: 'previousMonth', label: 'Previous Month' },
  { id: 'last90', label: 'Last 90 Days' },
  { id: 'all', label: 'All Time' },
  { id: 'custom', label: 'Custom Range' },
];

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function getRangeForPreset(presetId, customStart = '', customEnd = '') {
  const now = new Date();

  if (presetId === 'all') {
    return { startDate: '', endDate: '', interval: 'month', error: null };
  }

  if (presetId === 'today') {
    return {
      startDate: startOfDay(now).toISOString(),
      endDate: endOfDay(now).toISOString(),
      interval: 'day',
      error: null,
    };
  }

  if (presetId === 'yesterday') {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return {
      startDate: startOfDay(y).toISOString(),
      endDate: endOfDay(y).toISOString(),
      interval: 'day',
      error: null,
    };
  }

  if (presetId === 'last7') {
    const s = new Date(now);
    s.setDate(s.getDate() - 6);
    return {
      startDate: startOfDay(s).toISOString(),
      endDate: endOfDay(now).toISOString(),
      interval: 'day',
      error: null,
    };
  }

  if (presetId === 'last30') {
    const s = new Date(now);
    s.setDate(s.getDate() - 29);
    return {
      startDate: startOfDay(s).toISOString(),
      endDate: endOfDay(now).toISOString(),
      interval: 'day',
      error: null,
    };
  }

  if (presetId === 'thisMonth') {
    const s = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      startDate: startOfDay(s).toISOString(),
      endDate: endOfDay(now).toISOString(),
      interval: 'day',
      error: null,
    };
  }

  if (presetId === 'previousMonth') {
    const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const e = new Date(now.getFullYear(), now.getMonth(), 0);
    return {
      startDate: startOfDay(s).toISOString(),
      endDate: endOfDay(e).toISOString(),
      interval: 'day',
      error: null,
    };
  }

  if (presetId === 'last90') {
    const s = new Date(now);
    s.setDate(s.getDate() - 89);
    return {
      startDate: startOfDay(s).toISOString(),
      endDate: endOfDay(now).toISOString(),
      interval: 'week',
      error: null,
    };
  }

  // Custom range
  if (!customStart || !customEnd) {
    return { startDate: '', endDate: '', interval: 'day', error: null };
  }

  const sDate = new Date(`${customStart}T00:00:00`);
  const eDate = new Date(`${customEnd}T23:59:59.999`);
  if (Number.isNaN(sDate.getTime()) || Number.isNaN(eDate.getTime())) {
    return { startDate: '', endDate: '', interval: 'day', error: 'Invalid custom date.' };
  }
  if (sDate > eDate) {
    return {
      startDate: '',
      endDate: '',
      interval: 'day',
      error: 'Start date cannot be after end date.',
    };
  }
  if (sDate > endOfDay(now)) {
    return {
      startDate: '',
      endDate: '',
      interval: 'day',
      error: 'Start date cannot be in the future.',
    };
  }

  const diffDays = (eDate - sDate) / (1000 * 60 * 60 * 24);
  const interval = diffDays > 90 ? 'month' : diffDays > 30 ? 'week' : 'day';

  return {
    startDate: sDate.toISOString(),
    endDate: eDate.toISOString(),
    interval,
    error: null,
  };
}
