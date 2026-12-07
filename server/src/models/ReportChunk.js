import mongoose from 'mongoose';

const reportChunkSchema = new mongoose.Schema(
  {
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    chunkIndex: { type: Number, required: true },
    pageNumber: { type: Number, required: true },
    sectionGuess: { type: String, default: 'General' },
    content: { type: String, required: true },
    embedding: { type: [Number], default: [] },
    keywords: { type: [String], default: [] },
  },
  { timestamps: true }
);

reportChunkSchema.index({ reportId: 1, chunkIndex: 1 });

export const ReportChunk = mongoose.model('ReportChunk', reportChunkSchema);
