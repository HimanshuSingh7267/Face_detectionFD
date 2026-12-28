import { Calendar } from 'lucide-react';
import { DATE_PRESETS } from '../../utils/dateRange.js';

export default function DateRangeFilter({
  preset,
  customStart,
  customEnd,
  onPresetChange,
  onCustomStartChange,
  onCustomEndChange,
}) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div className="flex items-center gap-2 rounded-lg border border-[#D4E0DA] bg-white px-3 py-1.5 shadow-xs">
        <Calendar className="w-4 h-4 text-[#B88A1E] shrink-0" />
        <select
          value={preset}
          onChange={(e) => onPresetChange(e.target.value)}
          aria-label="Select date range"
          className="bg-transparent text-xs font-medium text-[#06231A] focus:outline-none cursor-pointer"
        >
          {DATE_PRESETS.map((p) => (
            <option key={p.id} value={p.id} className="bg-white text-[#06231A]">
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input
            type="date"
            value={customStart}
            onChange={(e) => onCustomStartChange(e.target.value)}
            aria-label="Custom start date"
            className="rounded-lg border border-[#D4E0DA] bg-white px-2.5 py-1.5 text-[#06231A] focus:outline-none focus:border-[#064E3B]"
          />
          <span className="text-[#4B635B]">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => onCustomEndChange(e.target.value)}
            aria-label="Custom end date"
            className="rounded-lg border border-[#D4E0DA] bg-white px-2.5 py-1.5 text-[#06231A] focus:outline-none focus:border-[#064E3B]"
          />
        </div>
      )}
    </div>
  );
}
