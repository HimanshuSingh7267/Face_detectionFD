import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function PerformanceChart({ performance, loading }) {
  const trend = performance?.processingTimeTrend || [];

  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-4 shadow-xs">
      <div>
        <h3 className="text-sm font-semibold text-[#06231A]">
          Processing Performance Analytics
        </h3>
        <p className="text-xs text-[#4B635B]">
          Latency trends and valid confidence averages (missing confidence excluded)
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <span className="text-[#4B635B] block">Avg Latency</span>
          <span className="text-base font-bold text-[#06231A]">
            {performance?.averageProcessingTime ?? 0} ms
          </span>
        </div>
        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <span className="text-[#4B635B] block">Min / Max</span>
          <span className="text-base font-bold text-[#06231A]">
            {performance?.minimumProcessingTime ?? 0} /{' '}
            {performance?.maximumProcessingTime ?? 0} ms
          </span>
        </div>
        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <span className="text-[#4B635B] block">Avg Faces</span>
          <span className="text-base font-bold text-[#06231A]">
            {performance?.averageFacesPerDetection ?? 0}
          </span>
        </div>
        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <span className="text-[#4B635B] block">Highest Faces</span>
          <span className="text-base font-bold text-[#B88A1E]">
            {performance?.highestFaceCount ?? 0}
          </span>
        </div>
        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <span className="text-[#4B635B] block">Avg Confidence</span>
          <span className="text-base font-bold text-[#047857]">
            {performance?.averageConfidence !== null &&
            performance?.averageConfidence !== undefined
              ? `${Math.round(performance.averageConfidence * 100)}%`
              : 'N/A'}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="h-52 rounded-lg bg-[#EEF3F0] animate-pulse" />
      ) : trend.length === 0 ? (
        <div className="h-52 flex items-center justify-center text-sm text-[#4B635B]">
          No performance data available for this range.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="perfGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#047857" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#047857" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2EAE6" />
              <XAxis dataKey="period" stroke="#4B635B" fontSize={12} />
              <YAxis stroke="#4B635B" fontSize={12} unit="ms" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#D4AF37',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  color: '#06231A',
                }}
              />
              <Area
                type="monotone"
                dataKey="averageProcessingTime"
                name="Avg Processing (ms)"
                stroke="#047857"
                fill="url(#perfGrad)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
