import { Outlet } from 'react-router-dom';
import { ScanFace } from 'lucide-react';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ScanFace className="w-6 h-6 text-sky-400" />
            <span className="font-semibold text-lg tracking-tight">FaceVision</span>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-400 border border-sky-500/20">
            Phase 1 — Setup
          </span>
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
