import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, RotateCcw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import {
  getFaceAuthStatus,
  grantFaceAuthConsent,
  withdrawFaceAuthConsent,
} from '../services/faceVerificationService.js';
import { useFaceVerification } from '../hooks/useFaceVerification.js';
import FaceCamera from '../components/face-auth/FaceCamera.jsx';
import LivenessChallenge from '../components/face-auth/LivenessChallenge.jsx';
import VerificationStatus from '../components/face-auth/VerificationStatus.jsx';
import VerificationProgress from '../components/face-auth/VerificationProgress.jsx';
import FaceAuthInstructions from '../components/face-auth/FaceAuthInstructions.jsx';
import Button from '../components/common/Button.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function FaceVerification() {
  const [statusLoading, setStatusLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState({
    isRegistered: false,
    verificationConsentGiven: false,
  });
  const [consentSaving, setConsentSaving] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [statusError, setStatusError] = useState(null);

  const {
    camera,
    stage,
    challenge,
    result,
    error: verifyError,
    beginSession,
    captureAndVerify,
    cancelVerification,
    clearError,
  } = useFaceVerification({ mode: 'verify' });

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const data = await getFaceAuthStatus();
      setAuthStatus(data);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleGrantConsent = async () => {
    setConsentSaving(true);
    setStatusError(null);
    try {
      const data = await grantFaceAuthConsent();
      setAuthStatus((prev) => ({ ...prev, ...data }));
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setConsentSaving(false);
    }
  };

  const handleWithdrawConsent = async () => {
    setConfirmWithdraw(false);
    setConsentSaving(true);
    setStatusError(null);
    cancelVerification();
    try {
      const data = await withdrawFaceAuthConsent();
      setAuthStatus(data);
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setConsentSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#06231A]">Face Verification</h2>
        <p className="text-sm text-[#4B635B]">
          Verify your identity 1:1 against your registered ArcFace profile with liveness checks.
        </p>
      </div>

      <ErrorMessage
        message={statusError || verifyError}
        onDismiss={() => {
          setStatusError(null);
          clearError();
        }}
      />

      {statusLoading ? (
        <div className="rounded-xl border border-[#DDE6E2] bg-white p-6">
          <Loader label="Checking face verification status..." />
        </div>
      ) : !authStatus.isRegistered ? (
        <div className="rounded-xl border border-[#D4AF37]/40 bg-white p-6 space-y-3 shadow-xs">
          <h3 className="text-base font-semibold text-[#06231A]">
            No Registered Face Profile
          </h3>
          <p className="text-sm text-[#4B635B]">
            Please register your face first before using 1:1 face verification or face login.
          </p>
          <Link
            to="/face-registration"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#064E3B] hover:bg-[#047857] text-white text-sm font-medium"
          >
            Go to Face Registration
          </Link>
        </div>
      ) : !authStatus.verificationConsentGiven ? (
        <div className="rounded-xl border border-[#D4AF37]/50 bg-white p-6 space-y-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FDF8E8] border border-[#E8D28A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#B88A1E]" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[#06231A]">
                Separate Face Verification Consent
              </h3>
              <p className="text-xs text-[#4B635B] leading-relaxed">
                Face registration consent does not automatically enable face verification or
                face login. By enabling face verification, you consent to temporary liveness
                frame analysis and 1:1 comparison against your encrypted template. Verification
                may fail under poor lighting, and password login remains available.
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="sm"
            disabled={consentSaving}
            onClick={handleGrantConsent}
          >
            <ShieldCheck className="w-4 h-4 text-[#E5C158]" />
            {consentSaving ? 'Enabling...' : 'Enable Face Verification'}
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <VerificationProgress stage={stage} />

            <FaceCamera
              videoRef={camera.videoRef}
              isActive={camera.isActive}
              permissionState={camera.permissionState}
              stage={stage}
            />

            <VerificationStatus stage={stage} result={result} />
          </div>

          <div className="space-y-4">
            <LivenessChallenge challenge={challenge} />

            <div className="rounded-xl border border-[#DDE6E2] bg-white p-5 space-y-3 shadow-xs">
              <h3 className="text-sm font-semibold text-[#06231A]">
                Verification Controls
              </h3>

              {!camera.isActive ? (
                <Button
                  variant="primary"
                  className="w-full"
                  disabled={camera.isStarting || stage === 'analyzing'}
                  onClick={beginSession}
                >
                  <Camera className="w-4 h-4 text-[#E5C158]" />
                  {stage === 'failed' || stage === 'inconclusive'
                    ? 'Retry Verification'
                    : 'Start Verification'}
                </Button>
              ) : (
                <div className="space-y-2">
                  <Button
                    variant="gold"
                    className="w-full"
                    disabled={stage === 'analyzing'}
                    onClick={captureAndVerify}
                  >
                    {stage === 'analyzing' ? 'Verifying...' : 'Complete Challenge & Verify'}
                  </Button>
                  <Button
                    variant="secondary"
                    className="w-full"
                    disabled={stage === 'analyzing'}
                    onClick={cancelVerification}
                  >
                    <X className="w-4 h-4" />
                    Cancel
                  </Button>
                </div>
              )}

              {stage === 'verified' && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={beginSession}
                >
                  <RotateCcw className="w-4 h-4" />
                  Verify Again
                </Button>
              )}

              <div className="pt-3 border-t border-[#E6EEEA]">
                <button
                  type="button"
                  onClick={() => setConfirmWithdraw(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Withdraw Verification Consent
                </button>
              </div>
            </div>

            <FaceAuthInstructions />
          </div>
        </div>
      )}

      {confirmWithdraw && (
        <div className="fixed inset-0 z-50 bg-[#031E16]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#D4AF37]/40 bg-white shadow-xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#06231A]">
              Withdraw Face Verification Consent?
            </h3>
            <p className="text-xs text-[#4B635B]">
              Withdrawing consent disables face verification and permanently removes your
              stored face profile. You can continue using password login.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmWithdraw(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleWithdrawConsent}
              >
                Withdraw &amp; Remove
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
