import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, KeyRound, ScanFace, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useFaceVerification } from '../hooks/useFaceVerification.js';
import FaceCamera from '../components/face-auth/FaceCamera.jsx';
import LivenessChallenge from '../components/face-auth/LivenessChallenge.jsx';
import VerificationProgress from '../components/face-auth/VerificationProgress.jsx';
import Button from '../components/common/Button.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

export default function FaceLogin() {
  const { completeExternalLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');

  const {
    camera,
    stage,
    challenge,
    error,
    beginSession,
    captureAndVerify,
    cancelVerification,
    clearError,
  } = useFaceVerification({ mode: 'login', email });

  const handleVerifyAndLogin = async () => {
    const authData = await captureAndVerify();
    if (authData?.token && authData?.user) {
      completeExternalLogin(authData);
      navigate('/', { replace: true });
    }
  };

  return (
    <div className="min-h-screen fv-emerald-silk flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-[#D4AF37]/35 bg-white shadow-2xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 rounded-xl fv-gold-gradient flex items-center justify-center mx-auto shadow-sm">
            <ScanFace className="w-6 h-6 text-[#04261C]" />
          </div>
          <h1 className="text-xl font-bold text-[#06231A]">Sign in with Face Verification</h1>
          <p className="text-xs text-[#4B635B]">
            Enter your account email and complete the live liveness challenge
          </p>
        </div>

        <ErrorMessage message={error} onDismiss={clearError} />

        <div className="space-y-1.5">
          <label htmlFor="face-login-email" className="text-xs font-medium text-[#355248]">
            Account Email Address
          </label>
          <input
            id="face-login-email"
            type="email"
            required
            disabled={camera.isActive || stage === 'analyzing'}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-[#D4E0DA] bg-[#F8FAF9] px-3.5 py-2.5 text-sm text-[#06231A] focus:outline-none focus:border-[#064E3B]"
          />
        </div>

        <VerificationProgress stage={stage} />

        <FaceCamera
          videoRef={camera.videoRef}
          isActive={camera.isActive}
          permissionState={camera.permissionState}
          stage={stage}
        />

        <LivenessChallenge challenge={challenge} />

        <div className="flex flex-wrap gap-3">
          {!camera.isActive ? (
            <Button
              variant="primary"
              className="flex-1"
              disabled={camera.isStarting || stage === 'analyzing'}
              onClick={beginSession}
            >
              <Camera className="w-4 h-4 text-[#E5C158]" />
              {stage === 'failed' ? 'Retry Face Login' : 'Start Camera & Challenge'}
            </Button>
          ) : (
            <>
              <Button
                variant="gold"
                className="flex-1"
                disabled={stage === 'analyzing'}
                onClick={handleVerifyAndLogin}
              >
                {stage === 'analyzing' ? 'Verifying...' : 'Verify & Sign In'}
              </Button>
              <Button
                variant="secondary"
                disabled={stage === 'analyzing'}
                onClick={cancelVerification}
              >
                <X className="w-4 h-4" />
                Cancel
              </Button>
            </>
          )}
        </div>

        <div className="pt-3 border-t border-[#E6EEEA] flex items-center justify-between text-xs">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[#047857] hover:text-[#064E3B] font-semibold"
          >
            <KeyRound className="w-3.5 h-3.5" />
            Use Password Login Instead
          </Link>
          <Link to="/register" className="text-[#4B635B] hover:text-[#06231A]">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
