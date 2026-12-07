import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    companyName: { type: String, default: 'Unknown Company', trim: true },
    ticker: { type: String, default: '', uppercase: true, trim: true },
    reportType: {
      type: String,
      enum: ['annual', 'quarterly', 'investor_presentation', 'drhp', 'other'],
      default: 'other',
    },
    fiscalPeriod: { type: String, default: '', trim: true },
    pageCount: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['processing', 'ready', 'failed'],
      default: 'processing',
    },
    errorMessage: { type: String, default: '' },
    extractedMetrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    executiveSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

export const Report = mongoose.model('Report', reportSchema);
