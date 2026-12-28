import { VideoOff } from 'lucide-react';

export default function FaceCamera({ videoRef, isActive, permissionState, stage }) {
  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#D4AF37]/40 fv-emerald-silk flex items-center justify-center shadow-sm">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-contain ${isActive ? 'block' : 'hidden'}`}
      />

      {isActive && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-44 h-56 sm:w-52 sm:h-64 rounded-full border-2 border-dashed border-[#E5C158]/80 shadow-[0_0_0_9999px_rgba(3,30,22,0.28)]" />
        </div>
      )}

      {isActive && (
        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#031E16]/85 border border-[#D4AF37]/50 text-xs font-medium text-white backdrop-blur">
          {stage === 'analyzing' ? 'Analyzing liveness & identity...' : 'Center face inside oval'}
        </div>
      )}

      {!isActive && (
        <div className="text-center px-6 py-10 space-y-2.5">
          <div className="w-12 h-12 rounded-full bg-white/10 border border-[#D4AF37]/40 flex items-center justify-center mx-auto">
            <VideoOff className="w-6 h-6 text-[#E5C158]" />
          </div>
          <p className="text-sm font-medium text-white">
            {permissionState === 'denied'
              ? 'Camera Permission Denied'
              : permissionState === 'unavailable'
              ? 'Camera Unavailable'
              : 'Camera Inactive'}
          </p>
          <p className="text-xs text-emerald-100/75 max-w-sm mx-auto">
            Click <span className="text-[#E5C158] font-medium">Start Verification</span> to
            activate your camera and receive a liveness challenge.
          </p>
        </div>
      )}
    </div>
  );
}
