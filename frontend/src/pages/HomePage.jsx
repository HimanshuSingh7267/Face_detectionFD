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
        <h1 className="text-3xl font-bold tracking-tight">
          FaceVision Architecture Ready
        </h1>
        <p className="text-slate-400 max-w-2xl">
          Frontend (React + Vite + Tailwind CSS), Backend (Node.js + Express), and
          Python AI Service scaffolding are initialized for Phase 1.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex items-start gap-3">
          <Server className="w-5 h-5 text-sky-400 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-slate-200">Backend API</p>
            <div className="flex items-center gap-1.5 mt-1 text-xs">
              {backendStatus === 'online' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Connected (Port 5000)</span>
                </>
              ) : backendStatus === 'checking' ? (
                <span className="text-slate-400">Checking connection...</span>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-amber-400">Offline (Start backend on 5000)</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex items-start gap-3">
          <Cpu className="w-5 h-5 text-indigo-400 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-slate-200">AI Detection Engine</p>
            <p className="text-xs text-slate-400 mt-1">
              Scheduled for Phase 2 (Port 8000)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
