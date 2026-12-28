import { env } from '../config/env.js';
import { checkAiHealth } from '../services/ai.service.js';

export function getRootStatus(_req, res) {
  res.status(200).json({
    success: true,
    service: 'FaceVision Backend API',
    environment: env.nodeEnv,
    message: 'FaceVision backend is running.',
  });
}

export async function getApiHealth(_req, res) {
  let aiStatus = 'offline';
  try {
    const aiHealth = await checkAiHealth();
    if (aiHealth?.ready || aiHealth?.status === 'healthy') {
      aiStatus = 'online';
    }
  } catch {
    aiStatus = 'offline';
  }

  res.status(200).json({
    success: true,
    status: 'healthy',
    service: 'facevision-backend',
    aiService: aiStatus,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}

export async function getAiHealth(_req, res, next) {
  try {
    const aiHealth = await checkAiHealth();
    return res.status(200).json({
      success: true,
      service: aiHealth.service || 'FaceVision AI Service',
      status: aiHealth.status || 'healthy',
      ready: Boolean(aiHealth.ready),
      detectorInitialized: Boolean(aiHealth.detectorInitialized),
    });
  } catch (error) {
    return next(error);
  }
}
