export default function PeriodComparison({ comparison }) {
  if (!comparison) {
    return (
      <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 text-xs text-[#4B635B] shadow-xs">
        Select a bounded date range (e.g., Today, Last 7 Days, Last 30 Days) to view previous-period comparison.
      </div>
    );
  }

  const { currentPeriod, previousPeriod, hasPreviousData, percentageChange } =
    comparison;

  if (!hasPreviousData) {
    return (
      <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 text-xs text-[#4B635B] shadow-xs">
        No records exist in the equivalent previous period for comparison.
      </div>
    );
  }

  const metrics = [
    {
      label: 'Detections',
      curr: currentPeriod.totalDetections,
      prev: previousPeriod.totalDetections,
      pct: percentageChange?.totalDetections,
    },
    {
      label: 'Faces Detected',
      curr: currentPeriod.totalFacesDetected,
      prev: previousPeriod.totalFacesDetected,
      pct: percentageChange?.totalFacesDetected,
    },
    {
      label: 'Avg Processing (ms)',
      curr: currentPeriod.averageProcessingTime,
      prev: previousPeriod.averageProcessingTime,
      pct: percentageChange?.averageProcessingTime,
    },
  ];

  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-3 shadow-xs">
      <h3 className="text-sm font-semibold text-[#06231A]">
        Previous Period Comparison
      </h3>
      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-lg border border-[#E2EAE6] bg-[#F6F8F7] p-3 space-y-1"
          >
            <span className="text-[#4B635B] block">{m.label}</span>
            <div className="flex items-baseline justify-between">
              <span className="text-base font-bold text-[#06231A]">{m.curr}</span>
              <span className="text-[#4B635B]">prev: {m.prev}</span>
            </div>
            {m.pct !== null && m.pct !== undefined && (
              <span className="text-[#B88A1E] font-semibold block">
                {m.pct >= 0 ? `+${m.pct}%` : `${m.pct}%`}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
