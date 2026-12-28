import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function DetectionActivityChart({
  trends = [],
  interval = 'day',
  onIntervalChange,
  loading,
}) {
  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-[#06231A]">
            Detection Activity Over Time
          </h3>
          <p className="text-xs text-[#4B635B]">
            Detections, faces, image runs, and live sessions from MongoDB
          </p>
        </div>

        {onIntervalChange && (
          <div className="inline-flex rounded-lg border border-[#D4E0DA] bg-[#F6F8F7] p-0.5 text-xs">
            {['day', 'week', 'month'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => onIntervalChange(opt)}
                className={`px-2.5 py-1 rounded-md capitalize cursor-pointer transition-colors ${
                  interval === opt
                    ? 'bg-[#064E3B] text-[#E5C158] font-semibold shadow-xs'
                    : 'text-[#4B635B] hover:text-[#06231A]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-64 rounded-lg bg-[#EEF3F0] animate-pulse" />
      ) : trends.length === 0 ? (
        <div className="h-64 flex items-center justify-center text-sm text-[#4B635B]">
          No detection activity found for the selected period.
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trends} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2EAE6" />
              <XAxis dataKey="period" stroke="#4B635B" fontSize={12} />
              <YAxis stroke="#4B635B" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#D4AF37',
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                  color: '#06231A',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line
                type="monotone"
                dataKey="totalDetections"
                name="Total Detections"
                stroke="#064E3B"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="totalFacesDetected"
                name="Faces Detected"
                stroke="#D4AF37"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="imageDetections"
                name="Image"
                stroke="#10B981"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="liveSessions"
                name="Live Sessions"
                stroke="#B88A1E"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
