import { useDetectionContext } from '../context/DetectionContext.jsx';

export default function Settings() {
  const {
    confidenceThreshold,
    setConfidenceThreshold,
    frameIntervalMs,
    setFrameIntervalMs,
  } = useDetectionContext();

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#06231A]">Settings</h2>
        <p className="text-sm text-[#4B635B]">
          Configure live detection thresholds and view active API endpoints.
        </p>
      </div>

      <div className="rounded-xl border border-[#DDE6E2] bg-white p-6 space-y-5 shadow-xs">
        <div>
          <div className="flex justify-between text-sm mb-2">
            <label htmlFor="conf-range" className="font-medium text-[#06231A]">
              Live Confidence Threshold
            </label>
            <span className="text-[#047857] font-semibold">
              {Math.round(confidenceThreshold * 100)}%
            </span>
          </div>
          <input
            id="conf-range"
            type="range"
            min="0.1"
            max="0.95"
            step="0.05"
            value={confidenceThreshold}
            onChange={(e) => setConfidenceThreshold(Number(e.target.value))}
            className="w-full accent-[#064E3B]"
          />
        </div>

        <div>
          <div className="flex justify-between text-sm mb-2">
            <label htmlFor="interval-range" className="font-medium text-[#06231A]">
              Live Frame Capture Interval
            </label>
            <span className="text-[#B88A1E] font-semibold">{frameIntervalMs} ms</span>
          </div>
          <input
            id="interval-range"
            type="range"
            min="150"
            max="1000"
            step="50"
            value={frameIntervalMs}
            onChange={(e) => setFrameIntervalMs(Number(e.target.value))}
            className="w-full accent-[#D4AF37]"
          />
        </div>

        <div className="pt-4 border-t border-[#E6EEEA] space-y-2 text-xs">
          <p className="font-medium text-[#355248]">Configured Backend Gateway</p>
          <p className="text-[#4B635B]">
            Backend API:{' '}
            <code className="text-[#06231A] bg-[#F0F5F2] px-1.5 py-0.5 rounded">
              {import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}
            </code>
          </p>
        </div>
      </div>
    </div>
  );
}
