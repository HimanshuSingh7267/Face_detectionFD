import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const COLORS = ['#047857', '#D4AF37'];

export default function DetectionTypeChart({ distribution, loading }) {
  const total = distribution?.totalDetections ?? 0;
  const chartData = [
    {
      name: 'Image Detection',
      value: distribution?.imageDetections ?? 0,
      pct: distribution?.percentages?.image ?? 0,
    },
    {
      name: 'Live Sessions',
      value: distribution?.liveSessions ?? 0,
      pct: distribution?.percentages?.live ?? 0,
    },
  ];

  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 flex flex-col shadow-xs">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-[#06231A]">
          Detection Type Distribution
        </h3>
        <p className="text-xs text-[#4B635B]">
          Total records: <span className="text-[#06231A] font-semibold">{total}</span>
        </p>
      </div>

      {loading ? (
        <div className="h-56 rounded-lg bg-[#EEF3F0] animate-pulse" />
      ) : total === 0 ? (
        <div className="h-56 flex items-center justify-center text-sm text-[#4B635B]">
          No records in selected period.
        </div>
      ) : (
        <>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={3}
                >
                  {chartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#D4AF37',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: '#06231A',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E6EEEA] text-xs">
            <div>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#047857] mr-1.5" />
              <span className="text-[#4B635B]">Image: </span>
              <span className="font-semibold text-[#06231A]">
                {chartData[0].pct}%
              </span>
            </div>
            <div>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#D4AF37] mr-1.5" />
              <span className="text-[#4B635B]">Live: </span>
              <span className="font-semibold text-[#06231A]">
                {chartData[1].pct}%
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
