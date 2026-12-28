import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_ENV_VARS = [
  'PORT',
  'NODE_ENV',
  'MONGODB_URI',
  'JWT_SECRET',
  'AI_SERVICE_URL',
];

export function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Check backend/.env against backend/.env.example.`
    );
  }

  const timeout = Number(process.env.AI_REQUEST_TIMEOUT || 30000);
  if (!Number.isFinite(timeout) || timeout <= 0) {
    throw new Error('AI_REQUEST_TIMEOUT must be a positive number (milliseconds).');
  }

  const maxMb = Number(process.env.MAX_IMAGE_SIZE_MB || 10);
  if (!Number.isFinite(maxMb) || maxMb <= 0) {
    throw new Error('MAX_IMAGE_SIZE_MB must be a positive number.');
  }
}

const maxImageSizeMb = Number(process.env.MAX_IMAGE_SIZE_MB || 10);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  faceEncryptionKey:
    process.env.FACE_ENCRYPTION_KEY || process.env.JWT_SECRET,
  duplicateHighThreshold: Number(process.env.DUPLICATE_HIGH_THRESHOLD || 0.6),
  duplicateInconclusiveThreshold: Number(
    process.env.DUPLICATE_INCONCLUSIVE_THRESHOLD || 0.45
  ),
  faceVerificationThreshold: Number(
    process.env.FACE_VERIFICATION_THRESHOLD || 0.55
  ),
  aiServiceUrl: process.env.AI_SERVICE_URL,
  frontendUrl:
    process.env.FRONTEND_URL || process.env.CORS_ORIGIN || 'http://localhost:5173',
  aiRequestTimeout: Number(process.env.AI_REQUEST_TIMEOUT || 30000),
  maxImageSizeMb,
  maxImageSizeBytes: Math.floor(maxImageSizeMb * 1024 * 1024),
};
