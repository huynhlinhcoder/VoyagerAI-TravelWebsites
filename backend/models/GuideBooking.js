const mongoose = require('mongoose');

/**
 * GuideBooking (T47) — PRIVATE 1-on-1 accompaniment.
 *
 * A trip owner requests a guide to accompany their OWN already-created AI trip
 * for a date range. This is distinct from GuideTour/TourRegistration (a packaged
 * tour product). The accepted booking's cost is folded into Trip.estimatedCost
 * via the same budget reconciliation path (never bypassed).
 */
const guideBookingSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: [true, 'Trip is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    guide: {
      // The guide's User document (role === 'guide').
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
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    numDays: {
      type: Number,
      required: true,
      min: 1,
    },
    // Snapshot of the guide's day rate at booking time + computed total.
    pricePerDayVnd: {
      type: Number,
      required: true,
      min: 0,
    },
    totalCostVnd: {
      type: Number,
      required: true,
      min: 0,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'cancelled', 'completed'],
      default: 'pending',
      index: true,
    },
    declineReason: {
      type: String,
      trim: true,
      default: '',
    },
    respondedAt: { type: Date },
  },
  { timestamps: true }
);

guideBookingSchema.index({ guide: 1, status: 1 });
guideBookingSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('GuideBooking', guideBookingSchema);
