const mongoose = require('mongoose');

/**
 * TourRegistration (T53) — a user's paid registration for ONE scheduled date of
 * a GuideTour.
 *
 * Payment ALWAYS flows through the platform (escrow): user → platform → guide,
 * never user → guide directly. A registration is created in `pending_payment`,
 * seats are reserved atomically at creation (findOneAndUpdate with a capacity
 * check IN the query filter — never read-then-write), and only a signed payment
 * webhook flips it to `confirmed`. If payment never completes the reserved seats
 * are released. Cancellation is enforced server-side against a fixed policy.
 */
const tourRegistrationSchema = new mongoose.Schema(
  {
    tour: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GuideTour',
      required: true,
      index: true,
    },
    guide: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // The scheduledDates subdoc _id chosen by the user + a snapshot of its date.
    scheduledDateId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    scheduledDate: {
      type: Date,
      required: true,
    },
    numSeats: {
      type: Number,
      required: true,
      min: 1,
    },
    // Snapshot of per-person price at registration time + computed total.
    pricePerPersonVnd: {
      type: Number,
      required: true,
      min: 0,
    },
    totalCostVnd: {
      type: Number,
      required: true,
      min: 0,
    },
    // Links to the escrow Transaction that pays the platform (T53).
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
    },
    status: {
      type: String,
      enum: ['pending_payment', 'confirmed', 'cancelled', 'refunded', 'completed'],
      default: 'pending_payment',
      index: true,
    },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true, default: '' },
    // Whether the server-side cancellation policy granted a refund.
    refundEligible: { type: Boolean, default: false },
    // Attendance after the scheduled date passes (T54).
    attendance: {
      type: String,
      enum: ['unknown', 'attended', 'no_show'],
      default: 'unknown',
    },
    attendanceMarkedAt: { type: Date },
  },
  { timestamps: true }
);

tourRegistrationSchema.index({ tour: 1, scheduledDateId: 1 });
tourRegistrationSchema.index({ user: 1, status: 1 });
tourRegistrationSchema.index({ guide: 1, status: 1 });

module.exports = mongoose.model('TourRegistration', tourRegistrationSchema);
