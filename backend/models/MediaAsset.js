const mongoose = require('mongoose');

/**
 * Tracks Cloudinary uploads created via /api/media so deletes are ownership-scoped.
 * Avatars and other direct uploadBuffer() callers may also register here when needed.
 */
const mediaAssetSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    url: {
      type: String,
      default: '',
    },
    folder: {
      type: String,
      default: 'misc',
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('MediaAsset', mediaAssetSchema);
