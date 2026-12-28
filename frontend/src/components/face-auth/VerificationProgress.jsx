const STEPS = [
  { id: 'ready', label: 'Ready' },
  { id: 'challenge', label: 'Liveness Prompt' },
  { id: 'analyzing', label: 'Analyzing' },
  { id: 'verified', label: 'Verified' },
];

export default function VerificationProgress({ stage }) {
  const activeIdx =
    stage === 'verified'
      ? 3
      : stage === 'analyzing'
      ? 2
      : stage === 'challenge'
      ? 1
      : 0;

  return (
    <div className="grid grid-cols-4 gap-2 text-[11px]">
      {STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        return (
          <div
            key={step.id}
            className={`rounded-lg px-2.5 py-2 text-center font-medium border ${
              done
                ? 'bg-[#EBF5F0] border-[#047857]/30 text-[#064E3B]'
                : 'bg-white border-[#DDE6E2] text-[#4B635B]'
            }`}
          >
            {step.label}
          </div>
        );
      })}
    </div>
  );
}
