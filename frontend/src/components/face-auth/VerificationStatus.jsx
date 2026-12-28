import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

export default function VerificationStatus({ stage, result }) {
  if (stage === 'verified') {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-[#047857] flex items-start gap-2.5">
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Identity Verified</p>
          <p className="mt-0.5">
            Liveness check ({result?.livenessStatus || 'passed'}) and 1:1 face verification succeeded.
          </p>
        </div>
      </div>
    );
  }

  if (stage === 'inconclusive') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Verification Inconclusive</p>
          <p className="mt-0.5">
            {result?.message || 'Please improve lighting, follow the liveness prompt, and retry.'}
          </p>
        </div>
      </div>
    );
  }

  if (stage === 'failed' && result?.message) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-start gap-2.5">
        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Verification Failed</p>
          <p className="mt-0.5">{result.message}</p>
        </div>
      </div>
    );
  }

  return null;
}
