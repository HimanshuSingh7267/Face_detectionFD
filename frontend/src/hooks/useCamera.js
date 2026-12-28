import { useCallback, useEffect, useRef, useState } from 'react';

function mapCameraError(err) {
  const name = err?.name || '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return {
      permissionState: 'denied',
      message:
        'Camera permission was denied. Please allow camera access in your browser settings and try again.',
    };
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return {
      permissionState: 'unavailable',
      message:
        'No webcam device was found. Connect a camera and try again.',
    };
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return {
      permissionState: 'unavailable',
      message:
        'Camera is already in use by another application or tab. Close it and retry.',
    };
  }
  if (name === 'OverconstrainedError') {
    return {
      permissionState: 'unavailable',
      message: 'Selected camera does not support the requested video constraints.',
    };
  }
  return {
    permissionState: 'unavailable',
    message: err?.message || 'Unable to access the webcam.',
  };
}

export function useCamera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [isActive, setIsActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [permissionState, setPermissionState] = useState('prompt');
  const [error, setError] = useState(null);
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const allDevices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
    setDevices(videoInputs);
    return videoInputs;
  }, []);

  const startCamera = useCallback(
    async (deviceIdOverride) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setPermissionState('unavailable');
        setError('Webcam API (getUserMedia) is not supported in this browser.');
        return false;
      }

      setIsStarting(true);
      setError(null);
      stopTracks();

      const targetId = deviceIdOverride || selectedDeviceId;
      const videoConstraint = targetId
        ? { deviceId: { exact: targetId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } };

      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: false,
        });
        streamRef.current = mediaStream;

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          await videoRef.current.play().catch(() => {});
        }

        const activeTrack = mediaStream.getVideoTracks()[0];
        const trackDeviceId = activeTrack?.getSettings?.()?.deviceId || targetId || '';
        if (trackDeviceId) {
          setSelectedDeviceId(trackDeviceId);
        }

        await refreshDevices();
        setPermissionState('granted');
        setIsActive(true);
        return true;
      } catch (err) {
        const mapped = mapCameraError(err);
        setPermissionState(mapped.permissionState);
        setError(mapped.message);
        stopTracks();
        return false;
      } finally {
        setIsStarting(false);
      }
    },
    [refreshDevices, selectedDeviceId, stopTracks]
  );

  const stopCamera = useCallback(() => {
    stopTracks();
    setError(null);
  }, [stopTracks]);

  const switchCamera = useCallback(async () => {
    const available = devices.length > 0 ? devices : await refreshDevices();
    if (available.length <= 1) return false;

    const currentIdx = available.findIndex((d) => d.deviceId === selectedDeviceId);
    const nextDevice = available[(currentIdx + 1) % available.length];
    if (!nextDevice) return false;

    return startCamera(nextDevice.deviceId);
  }, [devices, refreshDevices, selectedDeviceId, startCamera]);

  useEffect(() => {
    const handleGlobalLogout = () => {
      stopTracks();
    };
    window.addEventListener('facevision:logout', handleGlobalLogout);
    return () => {
      window.removeEventListener('facevision:logout', handleGlobalLogout);
      stopTracks();
    };
  }, [stopTracks]);

  return {
    videoRef,
    isActive,
    isStarting,
    permissionState,
    error,
    devices,
    selectedDeviceId,
    canSwitchCamera: devices.length > 1,
    startCamera,
    stopCamera,
    switchCamera,
  };
}
