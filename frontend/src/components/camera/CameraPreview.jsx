import { VideoOff } from 'lucide-react';
import FaceBoundingBox from './FaceBoundingBox.jsx';

export default function CameraPreview({
  videoRef,
  isActive,
  permissionState,
  faces,
  frameSize,
  faceCount,
}) {
  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[#D4AF37]/35 fv-emerald-silk flex items-center justify-center shadow-sm">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`w-full h-full object-contain ${isActive ? 'block' : 'hidden'}`}
      />

      {isActive && frameSize.width > 0 && frameSize.height > 0 && (
        <FaceBoundingBox
          faces={faces}
          sourceWidth={frameSize.width}
          sourceHeight={frameSize.height}
        />
      )}

      {isActive && (
        <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#031E16]/85 border border-[#D4AF37]/50 text-xs font-medium text-white backdrop-blur">
          Faces: <span className="text-[#E5C158] font-bold">{faceCount}</span>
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
            Click <span className="text-[#E5C158] font-medium">Start Camera</span> to
            request webcam access and preview the live feed.
          </p>
        </div>
      )}
    </div>
  );
}
