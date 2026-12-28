import mongoose from 'mongoose';

const faceBoxSchema = new mongoose.Schema(
  {
    faceId: { type: Number, min: 1 },
    x: { type: Number, required: true, min: 0 },
    y: { type: Number, required: true, min: 0 },
    width: { type: Number, required: true, min: 0 },
    height: { type: Number, required: true, min: 0 },
    confidence: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false }
);

const sessionStatsSchema = new mongoose.Schema(
  {
    startedAt: { type: Date },
    endedAt: { type: Date },
    durationMs: { type: Number, min: 0, default: 0 },
    totalFramesProcessed: { type: Number, min: 0, default: 0 },
    totalFacesDetected: { type: Number, min: 0, default: 0 },
    peakFaceCount: { type: Number, min: 0, default: 0 },
    sessionStatus: {
      type: String,
      enum: ['completed', 'interrupted'],
      default: 'completed',
    },
  },
  { _id: false }
);

const detectionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    detectionType: {
      type: String,
      enum: ['image', 'live'],
      required: [true, 'Detection type is required'],
    },
    sourceName: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    faceCount: {
      type: Number,
      required: true,
      min: [0, 'faceCount cannot be negative'],
    },
    faces: {
      type: [faceBoxSchema],
      default: [],
    },
    imageWidth: {
      type: Number,
      min: 0,
      default: 0,
    },
    imageHeight: {
      type: Number,
      min: 0,
      default: 0,
    },
    processingTime: {
      type: Number,
      min: 0,
      default: 0,
    },
    confidenceAverage: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    status: {
      type: String,
      enum: ['success', 'failed'],
      default: 'success',
    },
    sessionStats: {
      type: sessionStatsSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

detectionSchema.index({ createdAt: -1 });
detectionSchema.index({ user: 1, createdAt: -1 });
detectionSchema.index({ user: 1, detectionType: 1, createdAt: -1 });

const Detection = mongoose.model('Detection', detectionSchema);

export default Detection;
