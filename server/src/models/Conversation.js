import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    citations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    toolCalls: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: { type: String, default: 'New Analysis', trim: true },
    mode: {
      type: String,
      enum: ['report', 'stock', 'compare', 'general'],
      default: 'general',
    },
    reportIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Report' }],
    tickers: [{ type: String, uppercase: true, trim: true }],
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

export const Conversation = mongoose.model('Conversation', conversationSchema);
