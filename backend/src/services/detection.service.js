import {
  forwardAnnotatedImage,
  forwardFrameDetection,
  forwardImageDetection,
} from './ai.service.js';
import { saveImageDetection } from './history.service.js';

export async function detectImage(file, userId = null) {
  const result = await forwardImageDetection(file);
  const resultData = result?.data ?? result;

  let saved = null;
  try {
    saved = await saveImageDetection({
      userId,
      sourceName: file?.originalname,
      resultData,
    });
  } catch (error) {
    console.warn(`[History] Failed to save image detection: ${error.message}`);
  }

  return {
    message: result?.message || 'Face detection completed successfully',
    data: {
      ...resultData,
      detectionId: saved?._id || null,
    },
  };
}

export async function detectAnnotatedImage(file) {
  return forwardAnnotatedImage(file);
}

export async function detectFrame(file) {
  return forwardFrameDetection(file);
}
