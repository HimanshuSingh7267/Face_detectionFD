import { Users, Clock, Maximize2 } from 'lucide-react';

export default function DetectionResult({ result }) {
  if (!result) return null;

  const { faceCount, imageWidth, imageHeight, processingTime, faces = [] } = result;

  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-4 shadow-xs">
      <h2 className="text-sm font-semibold text-[#06231A]">Detection Results</h2>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <div className="flex items-center gap-1.5 text-xs text-[#4B635B]">
            <Users className="w-3.5 h-3.5 text-[#047857]" />
            <span>Faces</span>
          </div>
          <p className="text-xl font-bold text-[#06231A] mt-1">{faceCount}</p>
        </div>

        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <div className="flex items-center gap-1.5 text-xs text-[#4B635B]">
            <Clock className="w-3.5 h-3.5 text-[#B88A1E]" />
            <span>Time</span>
          </div>
          <p className="text-xl font-bold text-[#06231A] mt-1">
            {processingTime} <span className="text-xs font-normal text-[#4B635B]">ms</span>
          </p>
        </div>

        <div className="rounded-lg bg-[#F6F8F7] border border-[#E2EAE6] p-3">
          <div className="flex items-center gap-1.5 text-xs text-[#4B635B]">
            <Maximize2 className="w-3.5 h-3.5 text-[#064E3B]" />
            <span>Resolution</span>
          </div>
          <p className="text-sm font-semibold text-[#06231A] mt-2">
            {imageWidth} × {imageHeight}
          </p>
        </div>
      </div>

      {faces.length === 0 ? (
        <p className="text-sm text-[#4B635B] py-3">
          No human faces were detected in this image.
        </p>
      ) : (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-[#4B635B]">
            Detected Faces ({faces.length})
          </p>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {faces.map((face, idx) => {
              const pct = Math.round((face.confidence || 0) * 100);
              return (
                <div
                  key={face.faceId || idx}
                  className="rounded-lg border border-[#E2EAE6] bg-[#F8FAF9] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#064E3B]">
                      Face #{face.faceId || idx + 1}
                    </span>
                    <span className="font-semibold text-[#B88A1E]">
                      {pct}% confidence
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#E2EAE6] overflow-hidden">
                    <div
                      className="h-full fv-gold-gradient rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[#4B635B]">
                    Box: x={face.x}, y={face.y}, w={face.width}, h={face.height}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
