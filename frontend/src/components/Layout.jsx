import { Outlet } from 'react-router-dom';
import { ScanFace } from 'lucide-react';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] text-[#06231A]">
      <header className="border-b border-[#DDE6E2] bg-white/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg fv-gold-gradient flex items-center justify-center shadow-xs">
              <ScanFace className="w-5 h-5 text-[#04261C]" />
            </div>
            <span className="font-semibold text-lg tracking-tight text-[#06231A]">FaceVision</span>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#FDF8E8] text-[#8F6A14] border border-[#E8D28A]">
            Emerald &amp; Gold Edition
          </span>
        </div>
      </header>
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
