import { useCallback, useEffect, useRef, useState } from 'react';
import { useCamera } from './useCamera.js';
import {
  faceLogin,
  startVerificationChallenge,
  verifyFace,
} from '../services/faceVerificationService.js';

export function useFaceVerification({ mode = 'verify', email = '' } = {}) {
  const camera = useCamera();
  const canvasRef = useRef(null);
  const inFlightRef = useRef(false);

  const [stage, setStage] = useState('ready'); // ready | camera_active | challenge | analyzing | verified | failed | inconclusive
  const [challenge, setChallenge] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const captureSingleFrame = useCallback(() => {
    const video = camera.videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return Promise.resolve(null);
    }
    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return Promise.resolve(null);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
    });
  }, [camera.videoRef]);

  const beginSession = useCallback(async () => {
    if (inFlightRef.current) return;
    setError(null);
    setResult(null);

    if (mode === 'login' && !email.trim()) {
      setError('Please enter your account email address first.');
      return;
    }

    const opened = await camera.startCamera();
    if (!opened) return;

    try {
      const ch = await startVerificationChallenge(
        mode === 'login' ? { email: email.trim() } : {}
      );
      setChallenge(ch);
      setStage('challenge');
    } catch (err) {
      camera.stopCamera();
      setError(err.message || 'Failed to start verification challenge.');
      setStage('ready');
    }
  }, [camera, email, mode]);

  const captureAndVerify = useCallback(async () => {
    if (inFlightRef.current || !challenge?.challengeId) return;
    inFlightRef.current = true;
    setError(null);
    setStage('analyzing');

    try {
      const frames = [];
      for (let i = 0; i < 3; i += 1) {
        const blob = await captureSingleFrame();
        if (blob) frames.push(blob);
        if (i < 2) {
          await new Promise((r) => setTimeout(r, 350));
        }
      }

      if (frames.length < 2) {
        throw new Error('Camera frames were not ready. Please retry.');
      }

      if (mode === 'login') {
        const authData = await faceLogin({
          email: email.trim(),
          challengeId: challenge.challengeId,
          frames,
        });
        setResult(authData);
        setStage('verified');
        return authData;
      }

      const verifyRes = await verifyFace({
        challengeId: challenge.challengeId,
        frames,
      });
      setResult(verifyRes);
      if (verifyRes.verified) {
        setStage('verified');
      } else if (verifyRes.status === 'inconclusive') {
        setStage('inconclusive');
      } else {
        setStage('failed');
      }
      return verifyRes;
    } catch (err) {
      setError(err.message || 'Verification failed.');
      setStage('failed');
      return null;
    } finally {
      inFlightRef.current = false;
      camera.stopCamera();
      setChallenge(null);
    }
  }, [camera, captureSingleFrame, challenge, email, mode]);

  const cancelVerification = useCallback(() => {
    inFlightRef.current = false;
    camera.stopCamera();
    setChallenge(null);
    setStage('ready');
    setError(null);
  }, [camera]);

  useEffect(() => {
    return () => {
      camera.stopCamera();
    };
  }, [camera]);

  return {
    camera,
    stage,
    challenge,
    result,
    error: camera.error || error,
    beginSession,
    captureAndVerify,
    cancelVerification,
    clearError: () => setError(null),
  };
}
