const mongoose = require('mongoose');

const tripMemberSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['owner', 'member'],
      default: 'member',
    },
    contribution: {
      type: Number,
      min: 0,
      default: 0,
    },
    inviteToken: {
      type: String,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

tripMemberSchema.index({ trip: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('TripMember', tripMemberSchema);
