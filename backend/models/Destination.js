const mongoose = require('mongoose');
const { normalizeText } = require('../utils/text');

const destinationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Destination name is required'],
      trim: true,
      set: normalizeText,
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
      set: normalizeText,
    },
    region: {
      type: String,
      trim: true,
      set: normalizeText,
    },
    description: {
      type: String,
      trim: true,
      set: normalizeText,
    },
    coverImage: {
      type: String,
      trim: true,
    },
    photos: {
      type: [String],
      default: [],
    },
    timezone: {
      type: String,
      trim: true,
    },
    center: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Destination', destinationSchema);
