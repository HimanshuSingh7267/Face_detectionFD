import { Image as ImageIcon, Video } from 'lucide-react';

export default function RecentActivity({ sessions }) {
  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 flex flex-col shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-[#06231A]">
            Recent Detection Activity
          </h2>
          <p className="text-xs text-[#4B635B]">
            Latest persisted image &amp; live webcam sessions
          </p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <p className="text-sm text-[#4B635B] py-8 text-center">
          No detection sessions recorded yet.
        </p>
      ) : (
        <ul className="space-y-3">
          {sessions.slice(0, 5).map((item) => {
            const isLive = item.detectionType === 'live';
            return (
              <li
                key={item._id || item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#E2EAE6] bg-[#F8FAF9] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#DDE6E2] flex items-center justify-center shrink-0">
                    {isLive ? (
                      <Video className="w-4 h-4 text-[#B88A1E]" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-[#047857]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#06231A] truncate">
                      {item.sourceName || (isLive ? 'Webcam Session' : 'Uploaded Image')}
                    </p>
                    <p className="text-xs text-[#4B635B]">
                      {new Date(item.createdAt || item.timestamp).toLocaleTimeString()} ·{' '}
                      {item.processingTime} ms
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-[#047857] border border-emerald-200 shrink-0">
                  {item.faceCount} {item.faceCount === 1 ? 'face' : 'faces'}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
