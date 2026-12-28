import DateRangeFilter from './DateRangeFilter.jsx';
import ExportReportButton from './ExportReportButton.jsx';

export default function AnalyticsHeader({
  userName,
  lastUpdated,
  preset,
  customStart,
  customEnd,
  startDate,
  endDate,
  onPresetChange,
  onCustomStartChange,
  onCustomEndChange,
  onExportSuccess,
  onExportError,
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h2 className="text-xl font-bold text-[#06231A]">
          Analytics Dashboard
        </h2>
        <p className="text-sm text-[#4B635B]">
          Welcome back,{' '}
          <span className="text-[#047857] font-semibold">{userName || 'User'}</span>
          {lastUpdated && (
            <span> · Updated {new Date(lastUpdated).toLocaleTimeString()}</span>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <DateRangeFilter
          preset={preset}
          customStart={customStart}
          customEnd={customEnd}
          onPresetChange={onPresetChange}
          onCustomStartChange={onCustomStartChange}
          onCustomEndChange={onCustomEndChange}
        />
        <ExportReportButton
          reportType="daily"
          startDate={startDate}
          endDate={endDate}
          onSuccess={onExportSuccess}
          onError={onExportError}
        />
      </div>
    </div>
  );
}
