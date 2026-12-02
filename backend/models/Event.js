const mongoose = require('mongoose');
const { normalizeText } = require('../utils/text');

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      set: normalizeText,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      // Admin staff may keep an event in the content inbox before assigning it
      // to a destination. Public event queries always require a destination.
      required: false,
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    endDate: {
      type: Date,
    },
    venue: {
      type: String,
      trim: true,
      set: normalizeText,
    },
    category: {
      type: String,
      trim: true,
      index: true,
      set: normalizeText,
    },
    source: {
      type: String,
      trim: true,
      set: normalizeText,
    },
    sourceId: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    price: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: 'VND',
    },
    url: {
      type: String,
      trim: true,
    },
    coverImage: {
      type: String,
      trim: true,
    },
    posterUrl: {
      type: String,
      trim: true,
    },
    cachedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

eventSchema.index({ destination: 1, date: 1 });
eventSchema.index({ source: 1, sourceId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Event', eventSchema);
