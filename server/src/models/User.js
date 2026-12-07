import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const watchlistItemSchema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    experienceLevel: {
      type: String,
      enum: ['beginner', 'intermediate', 'pro'],
      default: 'beginner',
    },
    watchlist: { type: [watchlistItemSchema], default: [] },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    experienceLevel: this.experienceLevel,
    watchlist: this.watchlist,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
