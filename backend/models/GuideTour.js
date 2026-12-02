const mongoose = require('mongoose');

/**
 * A scheduled date instance for a packaged tour. Seats are tracked per date so
 * concurrent registrations decrement the right slot atomically (T53).
 */
const scheduledDateSchema = new mongoose.Schema(
  {
    date: { type: Date, required: true },
    // Seats already taken (confirmed + in-flight). maxParticipants lives on the
    // parent tour; remaining = tour.maxParticipants - seatsBooked.
    seatsBooked: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
);

/**
 * GuideTour (T51) — a reusable packaged tour PRODUCT created by an approved
 * guide. Any number of users can register+pay for a scheduled date
 * (TourRegistration, T53). Distinct from GuideBooking (private accompaniment).
 */
const guideTourSchema = new mongoose.Schema(
  {
    guide: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Guide is required'],
      index: true,
    },
    guideProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GuideProfile',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 8000,
    },
    destinationSlug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
    },
    itineraryOutline: {
      type: [String],
      default: [],
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },
    pricePerPersonVnd: {
      type: Number,
      required: true,
      min: 0,
    },
    maxParticipants: {
      type: Number,
      required: true,
      min: 1,
    },
    coverPhotoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    coverPhotoPublicId: {
      type: String,
      select: false,
      default: '',
    },
    scheduledDates: {
      type: [scheduledDateSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    // Admin moderation lock. While active the tour stays in draft and the guide
    // cannot publish it; only an admin can release it (/api/admin/tours/:id/release).
    moderationHold: {
      active: { type: Boolean, default: false },
      reason: { type: String, default: '' },
      at: { type: Date },
      by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    },
    // Rating aggregate from tour reviews (T55), recomputed server-side.
    stats: {
      avgRating: { type: Number, default: 0 },
      reviewCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

guideTourSchema.index({ status: 1, destinationSlug: 1 });

module.exports = mongoose.model('GuideTour', guideTourSchema);
