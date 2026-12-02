const mongoose = require('mongoose');

/**
 * Achievement / certification entry shown on a guide's public profile so users
 * can judge credibility (e.g. "Chứng chỉ HDV Quốc tế — Tổng cục Du lịch — 2022").
 */
const achievementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    issuer: { type: String, trim: true },
    year: { type: Number, min: 1950, max: 2100 },
    proofImageUrl: { type: String, trim: true },
  },
  { _id: false }
);

const certificationImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
  },
  { _id: false }
);

const guideProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      unique: true, // one profile per user (re-apply updates the same doc)
      index: true,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 4000,
    },
    languages: {
      type: [String],
      default: [],
    },
    // Destinations the guide operates in (matched against Trip.destination in T47).
    destinations: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Destination' }],
      default: [],
    },
    pricePerDayVnd: {
      type: Number,
      min: 0,
      default: 0,
    },
    certificationImages: {
      type: [certificationImageSchema],
      default: [],
    },
    achievements: {
      type: [achievementSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    // Set on reject (T45); cleared when the user re-applies.
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: { type: Date },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // --- Credibility aggregates (T50), recomputed by controllers, never trusted from client ---
    stats: {
      avgRating: { type: Number, default: 0 },
      reviewCount: { type: Number, default: 0 },
      completedBookings: { type: Number, default: 0 },
      completedTours: { type: Number, default: 0 },
      // response rate = accepted / (accepted + declined) on private bookings
      acceptedCount: { type: Number, default: 0 },
      declinedCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

guideProfileSchema.index({ status: 1, destinations: 1 });

// Virtual: verified badge is true once an admin approved the profile (T45/T50).
guideProfileSchema.virtual('verified').get(function () {
  return this.status === 'approved';
});

// Virtual: response rate as a 0-100 integer (T50).
guideProfileSchema.virtual('responseRate').get(function () {
  const { acceptedCount = 0, declinedCount = 0 } = this.stats || {};
  const total = acceptedCount + declinedCount;
  if (!total) return null;
  return Math.round((acceptedCount / total) * 100);
});

guideProfileSchema.set('toJSON', { virtuals: true });
guideProfileSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('GuideProfile', guideProfileSchema);
