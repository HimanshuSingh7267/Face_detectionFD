import {
  Activity,
  Users,
  Image as ImageIcon,
  Video,
  BarChart3,
  Clock,
} from 'lucide-react';

function DeltaBadge({ pct, invertGood = false }) {
  if (pct === null || pct === undefined) return null;
  const isPositive = pct >= 0;
  const good = invertGood ? !isPositive : isPositive;
  return (
    <span
      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
        good
          ? 'bg-emerald-50 text-[#047857] border border-emerald-200'
          : 'bg-rose-50 text-rose-700 border border-rose-200'
      }`}
    >
      {isPositive ? `+${pct}%` : `${pct}%`} vs prev
    </span>
  );
}

export default function SummaryCards({ summary, loading }) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-[#DDE6E2] bg-white p-5 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const pct = summary?.comparison?.hasPreviousData
    ? summary.comparison.percentageChange
    : null;

  const cards = [
    {
      title: 'Total Detections',
      value: summary?.totalDetections ?? 0,
      delta: pct?.totalDetections,
      icon: Activity,
      accent: 'text-[#047857] bg-emerald-50 border-emerald-200',
    },
    {
      title: 'Total Faces Detected',
      value: summary?.totalFacesDetected ?? 0,
      delta: pct?.totalFacesDetected,
      icon: Users,
      accent: 'text-[#8F6A14] bg-[#FDF8E8] border-[#E8D28A]',
    },
    {
      title: 'Image Detections',
      value: summary?.imageDetections ?? 0,
      delta: pct?.imageDetections,
      icon: ImageIcon,
      accent: 'text-[#064E3B] bg-[#EBF5F0] border-[#C6DED3]',
    },
    {
      title: 'Live Detection Sessions',
      value: summary?.liveSessions ?? 0,
      delta: pct?.liveSessions,
      icon: Video,
      accent: 'text-[#8F6A14] bg-[#FDF8E8] border-[#E8D28A]',
    },
    {
      title: 'Avg Faces / Detection',
      value: summary?.averageFacesPerDetection ?? 0,
      delta: pct?.averageFacesPerDetection,
      icon: BarChart3,
      accent: 'text-[#047857] bg-emerald-50 border-emerald-200',
    },
    {
      title: 'Avg Processing Time',
      value: `${summary?.averageProcessingTime ?? 0} ms`,
      delta: pct?.averageProcessingTime,
      invertGood: true,
      icon: Clock,
      accent: 'text-[#064E3B] bg-[#EBF5F0] border-[#C6DED3]',
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="rounded-xl border border-[#DDE6E2] bg-white p-5 flex items-start justify-between gap-3 shadow-xs hover:border-[#D4AF37]/60 transition-colors"
          >
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-[#4B635B]">
                {card.title}
              </p>
              <p className="text-2xl font-bold text-[#06231A]">{card.value}</p>
              <DeltaBadge pct={card.delta} invertGood={card.invertGood} />
            </div>
            <div
              className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${card.accent}`}
            >
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
