const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    role: {
      type: String,
      enum: ['user', 'guide', 'admin', 'locked'],
      default: 'user',
    },
    /**
     * Role before lock — restored on unlock so guides/admins are not demoted to user.
     * Only meaningful while role === 'locked'.
     */
    previousRole: {
      type: String,
      enum: ['user', 'guide', 'admin'],
      select: false,
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    avatarPublicId: {
      type: String,
      select: false,
      default: '',
    },
    refreshTokens: {
      type: [String],
      default: [],
      select: false,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    // Store only a SHA-256 hash: a database leak must not expose a usable link.
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
