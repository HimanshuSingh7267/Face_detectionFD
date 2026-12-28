import {
  Camera,
  CameraOff,
  Play,
  Pause,
  RotateCw,
  Square,
  SwitchCamera,
} from 'lucide-react';
import Button from '../common/Button.jsx';

export default function CameraControls({
  isCameraActive,
  isStarting,
  permissionState,
  detectionStatus,
  isProcessing,
  canSwitchCamera,
  faceCount,
  fps,
  onStartCamera,
  onStopCamera,
  onStartDetection,
  onPauseDetection,
  onResumeDetection,
  onStopDetection,
  onSwitchCamera,
}) {
  return (
    <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#06231A]">Camera Controls</h2>
        <span className="text-xs text-[#4B635B] capitalize">
          Permission: <span className="text-[#06231A] font-medium">{permissionState}</span>
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {!isCameraActive ? (
          <Button
            variant="primary"
            onClick={onStartCamera}
            disabled={isStarting}
            className="col-span-2 sm:col-span-1"
          >
            <Camera className="w-4 h-4 text-[#E5C158]" />
            {isStarting ? 'Starting...' : 'Start Camera'}
          </Button>
        ) : (
          <Button variant="danger" onClick={onStopCamera}>
            <CameraOff className="w-4 h-4" />
            Stop Camera
          </Button>
        )}

        {detectionStatus === 'idle' && (
          <Button
            variant="gold"
            onClick={onStartDetection}
            disabled={!isCameraActive}
          >
            <Play className="w-4 h-4" />
            Start Detection
          </Button>
        )}

        {detectionStatus === 'running' && (
          <Button variant="warning" onClick={onPauseDetection}>
            <Pause className="w-4 h-4" />
            Pause Detection
          </Button>
        )}

        {detectionStatus === 'paused' && (
          <Button
            variant="gold"
            onClick={onResumeDetection}
            disabled={!isCameraActive}
          >
            <RotateCw className="w-4 h-4" />
            Resume Detection
          </Button>
        )}

        {detectionStatus !== 'idle' && (
          <Button variant="secondary" onClick={onStopDetection}>
            <Square className="w-4 h-4" />
            Stop Detection
          </Button>
        )}

        {canSwitchCamera && (
          <Button
            variant="secondary"
            onClick={onSwitchCamera}
            disabled={!isCameraActive || isStarting}
          >
            <SwitchCamera className="w-4 h-4" />
            Switch Camera
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E6EEEA] text-xs">
        <div>
          <span className="text-[#4B635B] block">Camera Status</span>
          <span
            className={`font-semibold ${
              isCameraActive ? 'text-[#047857]' : 'text-[#4B635B]'
            }`}
          >
            {isCameraActive ? 'Active' : 'Stopped'}
          </span>
        </div>
        <div>
          <span className="text-[#4B635B] block">Detection Status</span>
          <span className="font-semibold text-[#B88A1E] capitalize">
            {detectionStatus}
          </span>
        </div>
        <div>
          <span className="text-[#4B635B] block">Processing</span>
          <span className="font-semibold text-[#06231A]">
            {isProcessing ? 'Analyzing frame' : 'Idle'}
          </span>
        </div>
        <div>
          <span className="text-[#4B635B] block">Faces / FPS</span>
          <span className="font-semibold text-[#06231A]">
            {faceCount} · {detectionStatus === 'running' ? `${fps.toFixed(1)} fps` : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}
