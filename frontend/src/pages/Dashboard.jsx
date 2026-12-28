import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Video, Image as ImageIcon, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useDetectionContext } from '../context/DetectionContext.jsx';
import {
  fetchAnalyticsDistribution,
  fetchAnalyticsPerformance,
  fetchAnalyticsSummary,
  fetchAnalyticsTrends,
} from '../services/analyticsService.js';
import { getRangeForPreset } from '../utils/dateRange.js';
import AnalyticsHeader from '../components/analytics/AnalyticsHeader.jsx';
import SummaryCards from '../components/analytics/SummaryCards.jsx';
import DetectionActivityChart from '../components/analytics/DetectionActivityChart.jsx';
import DetectionTypeChart from '../components/analytics/DetectionTypeChart.jsx';
import PerformanceChart from '../components/analytics/PerformanceChart.jsx';
import PeriodComparison from '../components/analytics/PeriodComparison.jsx';
import RecentActivity from '../components/dashboard/RecentActivity.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const { sessions } = useDetectionContext();

  const [preset, setPreset] = useState('last30');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [interval, setInterval] = useState('day');

  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [distribution, setDistribution] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exportMsg, setExportMsg] = useState(null);

  const range = getRangeForPreset(preset, customStart, customEnd);

  const handlePresetChange = (nextPreset) => {
    setPreset(nextPreset);
    const r = getRangeForPreset(nextPreset, customStart, customEnd);
    setInterval(r.interval);
  };

  const loadAnalytics = useCallback(async () => {
    if (range.error) {
      setError(range.error);
      return;
    }
    if (preset === 'custom' && (!customStart || !customEnd)) {
      return;
    }

    setLoading(true);
    setError(null);
    const params = {
      startDate: range.startDate || undefined,
      endDate: range.endDate || undefined,
    };

    try {
      const [sumRes, trendRes, distRes, perfRes] = await Promise.all([
        fetchAnalyticsSummary(params),
        fetchAnalyticsTrends({ ...params, interval }),
        fetchAnalyticsDistribution(params),
        fetchAnalyticsPerformance({ ...params, interval }),
      ]);
      setSummary(sumRes);
      setTrends(trendRes?.trends || []);
      setDistribution(distRes);
      setPerformance(perfRes);
      setLastUpdated(new Date().toISOString());
    } catch (err) {
      setError(err.message || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, [preset, customStart, customEnd, interval, range.startDate, range.endDate, range.error]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-6">
      <AnalyticsHeader
        userName={user?.name}
        lastUpdated={lastUpdated}
        preset={preset}
        customStart={customStart}
        customEnd={customEnd}
        startDate={range.startDate}
        endDate={range.endDate}
        onPresetChange={handlePresetChange}
        onCustomStartChange={setCustomStart}
        onCustomEndChange={setCustomEnd}
        onExportSuccess={(msg) => setExportMsg(msg)}
        onExportError={(msg) => setError(msg)}
      />

      <div className="flex flex-wrap gap-2.5">
        <Link
          to="/live-detection"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#064E3B] hover:bg-[#047857] text-white text-sm font-medium transition-colors shadow-xs"
        >
          <Video className="w-4 h-4 text-[#E5C158]" />
          Live Detection
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          to="/image-detection"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#F0F5F2] text-[#06231A] border border-[#D4E0DA] text-sm font-medium transition-colors shadow-xs"
        >
          <ImageIcon className="w-4 h-4 text-[#B88A1E]" />
          Image Detection
        </Link>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError(null)} />
      {exportMsg && (
        <div className="flex items-center gap-2 text-xs text-[#047857] bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>{exportMsg}</span>
        </div>
      )}

      <SummaryCards summary={summary} loading={loading} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DetectionActivityChart
            trends={trends}
            interval={interval}
            onIntervalChange={setInterval}
            loading={loading}
          />
        </div>
        <div>
          <DetectionTypeChart distribution={distribution} loading={loading} />
        </div>
      </div>

      <PeriodComparison comparison={summary?.comparison} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <PerformanceChart performance={performance} loading={loading} />
        </div>
        <div>
          <RecentActivity sessions={sessions} />
        </div>
      </div>
    </div>
  );
}
