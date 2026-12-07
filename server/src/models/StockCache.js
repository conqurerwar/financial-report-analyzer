import mongoose from 'mongoose';

const stockCacheSchema = new mongoose.Schema({
  ticker: { type: String, required: true, unique: true, uppercase: true, trim: true },
  snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  updatedAt: { type: Date, default: Date.now, expires: 1800 },
});

export const StockCache = mongoose.model('StockCache', stockCacheSchema);
