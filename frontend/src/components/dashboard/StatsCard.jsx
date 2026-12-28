export default function StatsCard({ title, value, subtitle, icon: Icon, accent = 'sky' }) {
  const accents = {
    sky: 'bg-sky-500/15 text-sky-400 border-sky-500/25',
    emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25',
    indigo: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/25',
    amber: 'bg-amber-500/15 text-amber-400 border-amber-500/25',
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
          {title}
        </p>
        <p className="text-2xl font-bold text-slate-100 mt-1.5 truncate">{value}</p>
        {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
            accents[accent] || accents.sky
          }`}
        >
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
