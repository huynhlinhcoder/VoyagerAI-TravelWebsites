const mongoose = require('mongoose');

/**
 * GuideMessage (T49) — question forwarded from trip chatbot to an accepted
 * private guide booking. AI answer may still be returned alongside; this stores
 * the hand-off so the guide can reply from their dashboard.
 */
const guideMessageSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GuideBooking',
      required: true,
      index: true,
    },
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toGuide: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    answer: {
      type: String,
      trim: true,
      default: '',
      maxlength: 4000,
    },
    status: {
      type: String,
      enum: ['pending', 'answered'],
      default: 'pending',
      index: true,
    },
    answeredAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('GuideMessage', guideMessageSchema);
