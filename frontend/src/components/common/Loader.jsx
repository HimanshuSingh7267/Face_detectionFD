import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Processing...' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-6 text-[#355248]">
      <Loader2 className="w-5 h-5 animate-spin text-[#B88A1E]" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
