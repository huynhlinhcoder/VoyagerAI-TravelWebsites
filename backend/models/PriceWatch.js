const mongoose = require('mongoose');

const priceWatchSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: true,
    },
    type: {
      type: String,
      enum: ['flight', 'hotel'],
      required: true,
    },
    dates: {
      checkIn: { type: Date, required: true },
      checkOut: { type: Date },
    },
    lastPrice: {
      type: Number,
    },
    lowestPrice: {
      type: Number,
    },
    threshold: {
      type: Number,
      default: 10, // percentage drop to trigger notification
    },
    active: {
      type: Boolean,
      default: true,
    },
    lastChecked: {
      type: Date,
    },
  },
  { timestamps: true }
);

priceWatchSchema.index({ active: 1, lastChecked: 1 });

module.exports = mongoose.model('PriceWatch', priceWatchSchema);
