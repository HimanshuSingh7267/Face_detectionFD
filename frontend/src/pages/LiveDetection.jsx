import { useCamera } from '../hooks/useCamera.js';
import { useFaceDetection } from '../hooks/useFaceDetection.js';
import CameraPreview from '../components/camera/CameraPreview.jsx';
import CameraControls from '../components/camera/CameraControls.jsx';
import FaceCounter from '../components/camera/FaceCounter.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function LiveDetection() {
  const {
    videoRef,
    isActive,
    isStarting,
    permissionState,
    error: cameraError,
    canSwitchCamera,
    startCamera,
    stopCamera,
    switchCamera,
  } = useCamera();

  const {
    detectionStatus,
    faces,
    faceCount,
    frameSize,
    processingTime,
    fps,
    isProcessing,
    error: detectionError,
    startDetection,
    pauseDetection,
    resumeDetection,
    stopDetection,
  } = useFaceDetection(videoRef, isActive);

  const handleStopCamera = () => {
    stopDetection();
    stopCamera();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#06231A]">Live Camera Detection</h2>
        <p className="text-sm text-[#4B635B]">
          Browser frames are captured locally on request and analyzed by the FastAPI AI service.
        </p>
      </div>

      <ErrorMessage message={cameraError || detectionError} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <CameraPreview
            videoRef={videoRef}
            isActive={isActive}
            permissionState={permissionState}
            faces={faces}
            frameSize={frameSize}
            faceCount={faceCount}
          />
          <FaceCounter
            faceCount={faceCount}
            fps={fps}
            processingTime={processingTime}
            detectionStatus={detectionStatus}
          />
        </div>

        <div className="space-y-4">
          <CameraControls
            isCameraActive={isActive}
            isStarting={isStarting}
            permissionState={permissionState}
            detectionStatus={detectionStatus}
            isProcessing={isProcessing}
            canSwitchCamera={canSwitchCamera}
            faceCount={faceCount}
            fps={fps}
            onStartCamera={() => startCamera()}
            onStopCamera={handleStopCamera}
            onStartDetection={startDetection}
            onPauseDetection={pauseDetection}
            onResumeDetection={resumeDetection}
            onStopDetection={stopDetection}
            onSwitchCamera={switchCamera}
          />

          <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-2.5 shadow-xs">
            <h3 className="text-sm font-semibold text-[#06231A]">
              Live Detections ({faceCount})
            </h3>
            {faces.length === 0 ? (
              <p className="text-xs text-[#4B635B]">
                {detectionStatus === 'running'
                  ? 'No faces currently in frame.'
                  : 'Start camera and detection to see live bounding boxes.'}
              </p>
            ) : (
              <ul className="space-y-2 max-h-52 overflow-y-auto">
                {faces.map((face, idx) => (
                  <li
                    key={face.faceId || idx}
                    className="flex items-center justify-between text-xs rounded-lg border border-[#E2EAE6] bg-[#F8FAF9] px-3 py-2"
                  >
                    <span className="font-medium text-[#064E3B]">
                      Face #{face.faceId || idx + 1}
                    </span>
                    <span className="text-[#4B635B]">
                      {face.width}×{face.height}
                    </span>
                    <span className="font-semibold text-[#B88A1E]">
                      {Math.round(face.confidence * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
