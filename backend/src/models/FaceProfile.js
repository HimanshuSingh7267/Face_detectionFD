import mongoose from 'mongoose';

const encryptedPayloadSchema = new mongoose.Schema(
  {
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
    ciphertext: { type: String, required: true },
    keyVersion: { type: String, default: 'v1' },
  },
  { _id: false }
);

const faceProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
    },
    encryptedEmbedding: {
      type: encryptedPayloadSchema,
      required: [true, 'Encrypted face embedding is required'],
      select: false,
    },
    embedding: {
      type: [Number],
      select: false,
      default: undefined,
    },
    embeddingDim: {
      type: Number,
      default: 512,
    },
    modelVersion: {
      type: String,
      default: 'arcface-onnx-v1',
      trim: true,
    },
    detectionConfidence: {
      type: Number,
      min: 0,
      max: 1,
      required: true,
    },
    faceBox: {
      x: { type: Number, min: 0 },
      y: { type: Number, min: 0 },
      width: { type: Number, min: 1 },
      height: { type: Number, min: 1 },
    },
    consentGiven: {
      type: Boolean,
      required: [true, 'Biometric consent is required'],
      validate: {
        validator: (val) => val === true,
        message: 'Explicit biometric consent must be accepted.',
      },
    },
    crossUserConsentGiven: {
      type: Boolean,
      required: [true, 'Cross-user duplicate matching consent is required'],
      validate: {
        validator: (val) => val === true,
        message: 'Cross-user duplicate check consent must be accepted.',
      },
    },
    consentAcceptedAt: {
      type: Date,
      required: true,
    },
    verificationConsentGiven: {
      type: Boolean,
      default: false,
    },
    verificationConsentAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['active', 'revoked'],
      default: 'active',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.encryptedEmbedding;
        delete ret.embedding;
        delete ret.__v;
        return ret;
      },
    },
  }
);

faceProfileSchema.index({ status: 1, user: 1 });

const FaceProfile = mongoose.model('FaceProfile', faceProfileSchema);

export default FaceProfile;
