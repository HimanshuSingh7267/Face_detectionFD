import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileBarChart2 } from 'lucide-react';
import { fetchAnalyticsReport } from '../services/analyticsService.js';
import { getRangeForPreset } from '../utils/dateRange.js';
import DateRangeFilter from '../components/analytics/DateRangeFilter.jsx';
import ExportReportButton from '../components/analytics/ExportReportButton.jsx';
import PeriodComparison from '../components/analytics/PeriodComparison.jsx';
import ReportTable from '../components/analytics/ReportTable.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function Reports() {
  const [reportType, setReportType] = useState('daily'); // 'daily' | 'weekly' | 'monthly'
  const [preset, setPreset] = useState('last30');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exportMsg, setExportMsg] = useState(null);

  const range = getRangeForPreset(preset, customStart, customEnd);

  const loadReport = useCallback(async () => {
    if (range.error) {
      setError(range.error);
      return;
    }
    if (preset === 'custom' && (!customStart || !customEnd)) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchAnalyticsReport({
        type: reportType,
        startDate: range.startDate || undefined,
        endDate: range.endDate || undefined,
      });
      setReportData(data);
    } catch (err) {
      setError(err.message || 'Failed to load report.');
    } finally {
      setLoading(false);
    }
  }, [reportType, preset, customStart, customEnd, range.startDate, range.endDate, range.error]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const summary = reportData?.summary;
  const dist = reportData?.distribution;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#06231A] flex items-center gap-2">
            <FileBarChart2 className="w-5 h-5 text-[#B88A1E]" />
            Detection Reports
          </h2>
          <p className="text-sm text-[#4B635B]">
            Daily, weekly, and monthly MongoDB reports with CSV and PDF export
          </p>
        </div>

        <ExportReportButton
          reportType={reportType}
          startDate={range.startDate}
          endDate={range.endDate}
          onSuccess={(msg) => setExportMsg(msg)}
          onError={(msg) => setError(msg)}
        />
      </div>

      <ErrorMessage message={error} onDismiss={() => setError(null)} />
      {exportMsg && (
        <div className="flex items-center gap-2 text-xs text-[#047857] bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
          <CheckCircle2 className="w-4 h-4" />
          <span>{exportMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE6E2] bg-white p-4 shadow-xs">
        <div className="inline-flex rounded-lg border border-[#D4E0DA] bg-[#F6F8F7] p-0.5 text-xs">
          {['daily', 'weekly', 'monthly'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setReportType(type)}
              className={`px-3.5 py-1.5 rounded-md capitalize cursor-pointer transition-colors ${
                reportType === type
                  ? 'bg-[#064E3B] text-[#E5C158] font-semibold'
                  : 'text-[#4B635B] hover:text-[#06231A]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <DateRangeFilter
          preset={preset}
          customStart={customStart}
          customEnd={customEnd}
          onPresetChange={setPreset}
          onCustomStartChange={setCustomStart}
          onCustomEndChange={setCustomEnd}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        <div className="rounded-xl border border-[#DDE6E2] bg-white p-4 shadow-xs">
          <span className="text-[#4B635B] block">Total Detections</span>
          <span className="text-2xl font-bold text-[#06231A] mt-1 block">
            {summary?.totalDetections ?? 0}
          </span>
        </div>
        <div className="rounded-xl border border-[#DDE6E2] bg-white p-4 shadow-xs">
          <span className="text-[#4B635B] block">Total Faces Detected</span>
          <span className="text-2xl font-bold text-[#047857] mt-1 block">
            {summary?.totalFacesDetected ?? 0}
          </span>
        </div>
        <div className="rounded-xl border border-[#DDE6E2] bg-white p-4 shadow-xs">
          <span className="text-[#4B635B] block">Avg Processing Time</span>
          <span className="text-2xl font-bold text-[#06231A] mt-1 block">
            {summary?.averageProcessingTime ?? 0} ms
          </span>
        </div>
        <div className="rounded-xl border border-[#DDE6E2] bg-white p-4 shadow-xs">
          <span className="text-[#4B635B] block">Type Breakdown</span>
          <span className="text-sm font-semibold text-[#B88A1E] mt-2 block">
            Image {dist?.percentages?.image ?? 0}% · Live {dist?.percentages?.live ?? 0}%
          </span>
        </div>
      </div>

      <PeriodComparison comparison={summary?.comparison} />

      <ReportTable rows={reportData?.rows || []} loading={loading} />
    </div>
  );
}
