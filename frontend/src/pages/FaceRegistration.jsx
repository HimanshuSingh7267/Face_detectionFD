import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ShieldCheck,
  SwitchCamera,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useCamera } from '../hooks/useCamera.js';
import {
  deleteFaceRegistration,
  getFaceRegistrationStatus,
  registerFace,
} from '../services/faceRegistrationService.js';
import ImageUploader from '../components/image/ImageUploader.jsx';
import Button from '../components/common/Button.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function FaceRegistration() {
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

  const canvasRef = useRef(null);

  const [statusLoading, setStatusLoading] = useState(true);
  const [registration, setRegistration] = useState({
    isRegistered: false,
    profile: null,
  });

  const [consentAccepted, setConsentAccepted] = useState(false);
  const [captureMode, setCaptureMode] = useState('webcam'); // 'webcam' | 'upload'
  const [capturedFile, setCapturedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [duplicateOutcome, setDuplicateOutcome] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [error, setError] = useState(null);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const data = await getFaceRegistrationStatus();
      setRegistration(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const setNewCapture = (file) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setCapturedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
    setSuccessMsg(null);
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Camera stream is not ready yet.');
      return;
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError('Failed to capture frame from webcam.');
          return;
        }
        const file = new File([blob], 'webcam-face-registration.jpg', {
          type: 'image/jpeg',
        });
        setNewCapture(file);
        stopCamera();
      },
      'image/jpeg',
      0.92
    );
  };

  const handleRegister = async () => {
    if (!consentAccepted) {
      setError('Please accept the biometric privacy notice first.');
      return;
    }
    if (!capturedFile) {
      setError('Capture or upload a clear face image first.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setDuplicateOutcome(null);
    setSuccessMsg(null);

    try {
      const data = await registerFace({
        imageFile: capturedFile,
        consentAccepted: true,
      });
      setRegistration(data);
      setCapturedFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl('');
      setSuccessMsg(
        'Your face template has been encrypted and registered. No likely duplicate detected.'
      );
    } catch (err) {
      if (err.details?.outcome) {
        setDuplicateOutcome(err.details.outcome);
      }
      setError(err.message || 'Face registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveProfile = async () => {
    setConfirmDelete(false);
    setDeleting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const data = await deleteFaceRegistration();
      setRegistration({ isRegistered: Boolean(data?.isRegistered), profile: null });
      setConsentAccepted(false);
      setSuccessMsg('Registered face profile removed.');
    } catch (err) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#06231A]">Face Registration</h2>
        <p className="text-sm text-[#4B635B]">
          Enroll your face once using ArcFace 512-D embeddings. Raw photos are never stored.
        </p>
      </div>

      <ErrorMessage message={cameraError || error} onDismiss={() => setError(null)} />

      {duplicateOutcome === 'possible_duplicate' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <p className="font-semibold">Potential Duplicate Registration Flagged</p>
          <p className="mt-0.5">
            Your submitted face closely matched an existing encrypted profile. Automatic
            enrollment has been blocked to prevent duplicate accounts.
          </p>
        </div>
      )}

      {duplicateOutcome === 'inconclusive' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-800">
          <p className="font-semibold">Inconclusive Duplicate Check</p>
          <p className="mt-0.5">
            Please capture a clearer, well-lit front-facing photo and try again.
          </p>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 text-xs text-[#047857] bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {statusLoading ? (
        <div className="rounded-xl border border-[#DDE6E2] bg-white p-6">
          <Loader label="Checking face registration status..." />
        </div>
      ) : registration.isRegistered && registration.profile ? (
        <div className="rounded-2xl border border-[#D4AF37]/40 fv-emerald-silk text-white p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl fv-gold-gradient flex items-center justify-center">
                <UserCheck className="w-6 h-6 text-[#04261C]" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-white">
                  Face Profile Active
                </h3>
                <p className="text-xs text-emerald-100/80">
                  Registered on{' '}
                  {new Date(registration.profile.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              disabled={deleting}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="w-4 h-4" />
              {deleting ? 'Removing...' : 'Remove Face Profile'}
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/15 text-xs">
            <div>
              <span className="text-emerald-200/70 block">Model</span>
              <span className="text-[#E5C158] font-semibold">
                {registration.profile.modelVersion}
              </span>
            </div>
            <div>
              <span className="text-emerald-200/70 block">Embedding Size</span>
              <span className="text-white font-semibold">
                {registration.profile.embeddingDim}-D Vector
              </span>
            </div>
            <div>
              <span className="text-emerald-200/70 block">Confidence</span>
              <span className="text-white font-semibold">
                {Math.round((registration.profile.detectionConfidence || 0) * 100)}%
              </span>
            </div>
            <div>
              <span className="text-emerald-200/70 block">Consent Accepted</span>
              <span className="text-white font-semibold">
                {new Date(registration.profile.consentAcceptedAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Consent Card */}
          <div className="rounded-xl border border-[#D4AF37]/40 bg-white p-5 space-y-3 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#FDF8E8] border border-[#E8D28A] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#B88A1E]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#06231A]">
                  Biometric Processing &amp; Cross-User Duplicate Check Notice
                </h3>
                <p className="text-xs text-[#4B635B] leading-relaxed">
                  FaceVision extracts a numerical 512-dimensional ArcFace mathematical
                  representation of your face, encrypts it with AES-256-GCM, and compares
                  it against existing encrypted templates to prevent duplicate accounts.
                  Raw photos and webcam frames are discarded immediately and never stored.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2.5 pt-2 text-xs font-medium text-[#06231A] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="w-4 h-4 accent-[#064E3B] rounded cursor-pointer"
              />
              <span>
                I explicitly consent to biometric face embedding extraction, encrypted
                storage, and cross-user duplicate matching.
              </span>
            </label>
          </div>

          {/* Capture Mode Selector */}
          <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#06231A]">
                Capture Face Sample
              </h3>
              <div className="inline-flex rounded-lg border border-[#D4E0DA] bg-[#F6F8F7] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setCaptureMode('webcam');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                    captureMode === 'webcam'
                      ? 'bg-[#064E3B] text-[#E5C158] font-semibold'
                      : 'text-[#4B635B] hover:text-[#06231A]'
                  }`}
                >
                  Webcam Capture
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setCaptureMode('upload');
                    setError(null);
                  }}
                  className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                    captureMode === 'upload'
                      ? 'bg-[#064E3B] text-[#E5C158] font-semibold'
                      : 'text-[#4B635B] hover:text-[#06231A]'
                  }`}
                >
                  Upload Photo
                </button>
              </div>
            </div>

            {captureMode === 'webcam' ? (
              <div className="space-y-4">
                <div className="relative w-full max-w-xl mx-auto aspect-video rounded-xl overflow-hidden border border-[#D4AF37]/35 fv-emerald-silk flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`w-full h-full object-contain ${isActive ? 'block' : 'hidden'}`}
                  />
                  {!isActive && (
                    <div className="text-center px-6 py-8 space-y-2">
                      <CameraOff className="w-8 h-8 text-[#E5C158] mx-auto" />
                      <p className="text-xs text-emerald-100/80">
                        {permissionState === 'denied'
                          ? 'Camera permission denied.'
                          : 'Click Start Camera, center your face, and capture a frame.'}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap justify-center gap-2.5">
                  {!isActive ? (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isStarting || !consentAccepted}
                      onClick={() => startCamera()}
                    >
                      <Camera className="w-4 h-4 text-[#E5C158]" />
                      {isStarting ? 'Starting...' : 'Start Camera'}
                    </Button>
                  ) : (
                    <>
                      <Button variant="gold" size="sm" onClick={handleCaptureFrame}>
                        <Camera className="w-4 h-4" />
                        Capture Face
                      </Button>
                      {canSwitchCamera && (
                        <Button variant="secondary" size="sm" onClick={switchCamera}>
                          <SwitchCamera className="w-4 h-4" />
                          Switch Camera
                        </Button>
                      )}
                      <Button variant="danger" size="sm" onClick={stopCamera}>
                        <CameraOff className="w-4 h-4" />
                        Stop Camera
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <ImageUploader
                onSelectFile={setNewCapture}
                onError={setError}
                disabled={!consentAccepted || submitting}
              />
            )}

            {previewUrl && (
              <div className="pt-4 border-t border-[#E6EEEA] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={previewUrl}
                    alt="Captured face preview"
                    className="w-20 h-20 object-cover rounded-xl border border-[#D4AF37]/50"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-[#06231A]">Face Sample Ready</p>
                    <p className="text-[#4B635B]">{capturedFile?.name}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setPreviewUrl('');
                      setCapturedFile(null);
                    }}
                  >
                    Retake
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={!consentAccepted || submitting}
                    onClick={handleRegister}
                  >
                    <Upload className="w-4 h-4 text-[#E5C158]" />
                    {submitting ? 'Registering...' : 'Register Face'}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-[#031E16]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/40 bg-white shadow-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#06231A]">
              Remove Registered Face Profile?
            </h3>
            <p className="text-xs text-[#4B635B]">
              This will permanently delete your stored ArcFace embedding from MongoDB.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={handleRemoveProfile}>
                Confirm Remove
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
