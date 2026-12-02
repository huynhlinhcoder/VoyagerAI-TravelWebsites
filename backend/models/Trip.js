const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
  {
    place: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Place',
    },
    name: {
      type: String,
      trim: true,
    },
    startTime: { type: String },
    endTime: { type: String },
    estimatedCost: { type: Number, min: 0, default: 0 },
    travelCostFromPrev: { type: Number, min: 0, default: 0 },
    travelMode: { type: String },
    notes: { type: String },
  },
  { _id: false }
);

const daySchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, min: 1 },
    date: { type: Date },
    stops: { type: [stopSchema], default: [] },
    dayCost: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
      index: true,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      required: [true, 'Destination is required'],
    },
    title: {
      type: String,
      trim: true,
    },
    budget: {
      type: Number,
      required: [true, 'Budget is required'],
      min: 0,
    },
    currency: {
      type: String,
      default: 'VND',
    },
    estimatedCost: {
      type: Number,
      min: 0,
      default: 0,
    },
    numDays: {
      type: Number,
      required: [true, 'Number of days is required'],
      min: 1,
    },
    startDate: {
      type: Date,
    },
    preferences: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    itinerary: {
      type: [daySchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['draft', 'generating', 'planned', 'completed', 'cancelled'],
      default: 'draft',
      index: true,
    },
    warnings: {
      type: [String],
      default: [],
    },
    isFavorite: {
      type: Boolean,
      default: false,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Trip', tripSchema);
