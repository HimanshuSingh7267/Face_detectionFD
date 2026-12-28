import mongoose from 'mongoose';

const NINETY_DAYS_SECONDS = 90 * 24 * 60 * 60;

const verificationAuditSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    method: {
      type: String,
      enum: ['face_verify', 'face_login', 'consent_granted', 'consent_withdrawn'],
      required: true,
    },
    result: {
      type: String,
      enum: ['verified', 'failed', 'inconclusive', 'rejected', 'updated'],
      required: true,
    },
    livenessStatus: {
      type: String,
      enum: ['passed', 'failed', 'inconclusive', 'skipped'],
      default: 'skipped',
    },
    failureCategory: {
      type: String,
      default: null,
      trim: true,
      maxlength: 80,
    },
    challengeId: {
      type: String,
      default: null,
      trim: true,
    },
    ipAddress: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

verificationAuditSchema.index({ user: 1, createdAt: -1 });
verificationAuditSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: NINETY_DAYS_SECONDS }
);

const VerificationAudit = mongoose.model(
  'VerificationAudit',
  verificationAuditSchema
);

export default VerificationAudit;
