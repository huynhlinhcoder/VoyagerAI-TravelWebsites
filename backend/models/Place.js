const mongoose = require('mongoose');

const placeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Place name is required'],
      trim: true,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'Destination is required'],
    },
    googlePlaceId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    category: {
      type: String,
      trim: true,
    },
    types: {
      type: [String],
      default: [],
    },
    address: {
      type: String,
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number],
        required: [true, 'Coordinates are required'],
        validate: {
          validator: (v) => Array.isArray(v) && v.length === 2,
          message: 'Coordinates must be [lng, lat]',
        },
      },
    },
    priceLevel: {
      type: Number,
      min: 0,
      max: 4,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
    },
    userRatingsTotal: {
      type: Number,
      default: 0,
    },
    openingHours: {
      type: mongoose.Schema.Types.Mixed,
    },
    photos: {
      type: [String],
      default: [],
    },
    priceOverride: {
      type: Number,
      min: 0,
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

placeSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Place', placeSchema);
