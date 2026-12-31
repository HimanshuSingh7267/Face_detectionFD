import { useEffect, useState } from 'react';
import { Server, Cpu, CheckCircle2, AlertCircle } from 'lucide-react';
import { checkBackendHealth } from '../services/api.js';

export default function HomePage() {
  const [backendStatus, setBackendStatus] = useState('checking');

  useEffect(() => {
    let active = true;
    checkBackendHealth()
      .then((res) => {
        if (active) setBackendStatus(res?.status === 'healthy' ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setBackendStatus('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-[#06231A]">
          FaceVision Architecture Ready
        </h1>
        <p className="text-[#4B635B] max-w-2xl">
          Frontend (React + Vite + Tailwind CSS), Backend (Node.js + Express), and
          Python AI Service are running on the Emerald, Gold &amp; White theme.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
        <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 flex items-start gap-3 shadow-xs">
          <Server className="w-5 h-5 text-[#047857] mt-0.5" />
          <div>
            <p className="text-sm font-medium text-[#06231A]">Backend API</p>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              {backendStatus === 'online' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#047857]" />
                  <span className="text-[#047857]">Connected (Port 5000)</span>
                </>
              ) : backendStatus === 'checking' ? (
                <span className="text-[#4B635B]">Checking connection...</span>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-[#B88A1E]" />
                  <span className="text-[#8F6A14]">Offline (Start backend on 5000)</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 flex items-start gap-3 shadow-xs">
          <Cpu className="w-5 h-5 text-[#B88A1E] mt-0.5" />
          <div>
            <p className="text-sm font-medium text-[#06231A]">AI Detection Engine</p>
            <p className="text-xs text-[#4B635B] mt-1">
              FastAPI + MediaPipe + ArcFace (Port 8000)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
