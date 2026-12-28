import { useCallback, useEffect, useRef, useState } from 'react';
import { useDetectionContext } from '../context/DetectionContext.jsx';
import { detectFacesInFrame } from '../services/detectionService.js';

export function useFaceDetection(videoRef, isCameraActive) {
  const { confidenceThreshold, frameIntervalMs, saveLiveSession } =
    useDetectionContext();

  const [detectionStatus, setDetectionStatus] = useState('idle');
  const [faces, setFaces] = useState([]);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  const [processingTime, setProcessingTime] = useState(0);
  const [fps, setFps] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const loopActiveRef = useRef(false);
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const canvasRef = useRef(null);
  const lastCycleTimeRef = useRef(null);
  const sessionStatsRef = useRef({
    startedAt: null,
    frames: 0,
    totalFaces: 0,
    peakFaces: 0,
    totalConf: 0,
    confCount: 0,
    totalProcMs: 0,
    width: 0,
    height: 0,
  });

  const clearScheduledFrame = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const persistAggregatedSession = useCallback(
    (sessionStatus) => {
      const s = sessionStatsRef.current;
      if (!s.startedAt || s.frames === 0) {
        return;
      }

      const payload = {
        startedAt: s.startedAt,
        endedAt: new Date().toISOString(),
        totalFramesProcessed: s.frames,
        totalFacesDetected: s.totalFaces,
        peakFaceCount: s.peakFaces,
        averageConfidence:
          s.confCount > 0 ? Number((s.totalConf / s.confCount).toFixed(2)) : 0,
        averageProcessingTime: Math.round(s.totalProcMs / s.frames),
        imageWidth: s.width,
        imageHeight: s.height,
        sessionStatus,
      };

      sessionStatsRef.current = {
        startedAt: null,
        frames: 0,
        totalFaces: 0,
        peakFaces: 0,
        totalConf: 0,
        confCount: 0,
        totalProcMs: 0,
        width: 0,
        height: 0,
      };

      saveLiveSession(payload);
    },
    [saveLiveSession]
  );

  const captureFrameBlob = useCallback(() => {
    const video = videoRef.current;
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
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.8);
    });
  }, [videoRef]);

  const runCycle = useCallback(async () => {
    if (!loopActiveRef.current) return;

    const blob = await captureFrameBlob();
    if (!loopActiveRef.current) return;

    if (!blob) {
      timerRef.current = setTimeout(runCycle, frameIntervalMs);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsProcessing(true);

    try {
      const response = await detectFacesInFrame(blob, controller.signal);
      if (!loopActiveRef.current || !response) return;

      const data = response.data || {};
      const filteredFaces = (data.faces || []).filter(
        (f) => f.confidence >= confidenceThreshold
      );

      setFaces(filteredFaces);
      setFrameSize({
        width: data.imageWidth || 0,
        height: data.imageHeight || 0,
      });
      setProcessingTime(data.processingTime ?? 0);
      setError(null);

      const now = performance.now();
      if (lastCycleTimeRef.current !== null) {
        const deltaSec = (now - lastCycleTimeRef.current) / 1000;
        if (deltaSec > 0) {
          const instFps = 1 / deltaSec;
          setFps((prev) =>
            prev === 0
              ? Number(instFps.toFixed(1))
              : Number((prev * 0.7 + instFps * 0.3).toFixed(1))
          );
        }
      }
      lastCycleTimeRef.current = now;

      const s = sessionStatsRef.current;
      s.frames += 1;
      s.totalFaces += filteredFaces.length;
      s.totalProcMs += data.processingTime ?? 0;
      s.width = data.imageWidth || s.width;
      s.height = data.imageHeight || s.height;
      if (filteredFaces.length > s.peakFaces) {
        s.peakFaces = filteredFaces.length;
      }
      filteredFaces.forEach((f) => {
        s.totalConf += f.confidence;
        s.confCount += 1;
      });
    } catch (err) {
      if (loopActiveRef.current) {
        setError(err.message || 'Live detection error.');
      }
    } finally {
      setIsProcessing(false);
      if (loopActiveRef.current) {
        timerRef.current = setTimeout(runCycle, frameIntervalMs);
      }
    }
  }, [captureFrameBlob, confidenceThreshold, frameIntervalMs]);

  const startDetection = useCallback(() => {
    if (!isCameraActive || loopActiveRef.current) return;
    setError(null);
    sessionStatsRef.current = {
      startedAt: new Date().toISOString(),
      frames: 0,
      totalFaces: 0,
      peakFaces: 0,
      totalConf: 0,
      confCount: 0,
      totalProcMs: 0,
      width: 0,
      height: 0,
    };
    lastCycleTimeRef.current = null;
    loopActiveRef.current = true;
    setDetectionStatus('running');
    runCycle();
  }, [isCameraActive, runCycle]);

  const pauseDetection = useCallback(() => {
    if (!loopActiveRef.current) return;
    loopActiveRef.current = false;
    clearScheduledFrame();
    setIsProcessing(false);
    setDetectionStatus('paused');
  }, [clearScheduledFrame]);

  const resumeDetection = useCallback(() => {
    if (!isCameraActive || loopActiveRef.current) return;
    setError(null);
    lastCycleTimeRef.current = null;
    loopActiveRef.current = true;
    setDetectionStatus('running');
    runCycle();
  }, [isCameraActive, runCycle]);

  const stopDetection = useCallback(() => {
    loopActiveRef.current = false;
    clearScheduledFrame();
    setIsProcessing(false);
    persistAggregatedSession('completed');
    setDetectionStatus('idle');
    setFaces([]);
    setFps(0);
    setProcessingTime(0);
  }, [clearScheduledFrame, persistAggregatedSession]);

  useEffect(() => {
    if (!isCameraActive && detectionStatus !== 'idle') {
      stopDetection();
    }
  }, [isCameraActive, detectionStatus, stopDetection]);

  useEffect(() => {
    return () => {
      if (loopActiveRef.current) {
        persistAggregatedSession('interrupted');
      }
      loopActiveRef.current = false;
      clearScheduledFrame();
    };
  }, [clearScheduledFrame, persistAggregatedSession]);

  return {
    detectionStatus,
    faces,
    faceCount: faces.length,
    frameSize,
    processingTime,
    fps,
    isProcessing,
    error,
    startDetection,
    pauseDetection,
    resumeDetection,
    stopDetection,
  };
}
