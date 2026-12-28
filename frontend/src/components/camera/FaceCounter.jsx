import { Users, Activity, Clock } from 'lucide-react';

export default function FaceCounter({
  faceCount = 0,
  fps = 0,
  processingTime = 0,
  detectionStatus = 'idle',
}) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="rounded-xl border border-[#DDE6E2] bg-white p-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-xs text-[#4B635B]">
          <Users className="w-3.5 h-3.5 text-[#047857]" />
          <span>Detected Faces</span>
        </div>
        <p className="text-2xl font-bold text-[#06231A] mt-1">{faceCount}</p>
      </div>

      <div className="rounded-xl border border-[#DDE6E2] bg-white p-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-xs text-[#4B635B]">
          <Activity className="w-3.5 h-3.5 text-[#B88A1E]" />
          <span>Live FPS</span>
        </div>
        <p className="text-2xl font-bold text-[#06231A] mt-1">
          {detectionStatus === 'running' ? fps.toFixed(1) : '0.0'}
        </p>
      </div>

      <div className="rounded-xl border border-[#DDE6E2] bg-white p-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-xs text-[#4B635B]">
          <Clock className="w-3.5 h-3.5 text-[#064E3B]" />
          <span>Latency</span>
        </div>
        <p className="text-2xl font-bold text-[#06231A] mt-1">
          {processingTime} <span className="text-xs font-normal text-[#4B635B]">ms</span>
        </p>
      </div>
    </div>
  );
}
