import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDatabase() {
  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 3000,
    });
    console.log('[FaceVision DB] MongoDB connected.');
    return true;
  } catch (error) {
    console.warn(
      `[FaceVision DB] MongoDB not connected (${error.message}). Continuing in API-gateway mode.`
    );
    return false;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
