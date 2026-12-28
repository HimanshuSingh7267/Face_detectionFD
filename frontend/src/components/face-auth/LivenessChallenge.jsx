import { Sparkles, Clock } from 'lucide-react';

export default function LivenessChallenge({ challenge }) {
  if (!challenge) return null;

  return (
    <div className="rounded-xl border border-[#D4AF37]/50 bg-[#FDF8E8] p-4 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#8F6A14]">
          <Sparkles className="w-4 h-4" />
          Liveness Challenge
        </span>
        <span className="inline-flex items-center gap-1 text-[#8F6A14]">
          <Clock className="w-3.5 h-3.5" />
          Expires in {challenge.expiresIn}s
        </span>
      </div>
      <ul className="space-y-1 text-xs text-[#06231A] font-medium">
        {(challenge.instructions || []).map((line, idx) => (
          <li key={idx}>• {line}</li>
        ))}
      </ul>
    </div>
  );
}
