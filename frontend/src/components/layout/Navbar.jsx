import { useEffect, useState } from 'react';
import { Menu, Cpu, Server } from 'lucide-react';
import {
  checkAiServiceHealth,
  checkBackendHealth,
} from '../../services/api.js';

export default function Navbar({ onMenuClick, title }) {
  const [aiOnline, setAiOnline] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null);

  useEffect(() => {
    let active = true;

    checkAiServiceHealth()
      .then((res) => {
        if (active) setAiOnline(Boolean(res?.ready ?? res?.status === 'healthy'));
      })
      .catch(() => {
        if (active) setAiOnline(false);
      });

    checkBackendHealth()
      .then((res) => {
        if (active) setBackendOnline(res?.status === 'healthy');
      })
      .catch(() => {
        if (active) setBackendOnline(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="h-16 border-b border-[#DDE6E2] bg-white/90 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg text-[#355248] hover:text-[#06231A] hover:bg-[#EBF2EE] cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-block w-1.5 h-5 rounded-full fv-gold-gradient" />
          <h1 className="text-base sm:text-lg font-semibold text-[#06231A] truncate">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 text-xs">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-medium ${
            aiOnline === true
              ? 'bg-emerald-50 text-[#047857] border-emerald-200'
              : aiOnline === false
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-[#F0F5F2] text-[#4B635B] border-[#DDE6E2]'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">AI Service:</span>
          <span>
            {aiOnline === true ? 'Online' : aiOnline === false ? 'Offline' : '...'}
          </span>
        </span>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-medium ${
            backendOnline === true
              ? 'bg-[#FDF8E8] text-[#8F6A14] border-[#E8D28A]'
              : backendOnline === false
              ? 'bg-amber-50 text-amber-700 border-amber-200'
              : 'bg-[#F0F5F2] text-[#4B635B] border-[#DDE6E2]'
          }`}
        >
          <Server className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Backend:</span>
          <span>
            {backendOnline === true
              ? 'Online'
              : backendOnline === false
              ? 'Offline'
              : '...'}
          </span>
        </span>
      </div>
    </header>
  );
}
