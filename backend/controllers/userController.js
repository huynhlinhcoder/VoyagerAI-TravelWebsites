const User = require('../models/User');
const MediaAsset = require('../models/MediaAsset');
const { uploadBuffer, deleteAsset } = require('../services/mediaService');

// GET /api/users/me
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/users/me  — update name only (email/role are immutable here)
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (typeof req.body.name === 'string' && req.body.name.trim()) {
      user.name = req.body.name.trim();
    }
    await user.save();

    res.json({
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// PUT /api/users/me/avatar  — multipart, field "file"
const updateAvatar = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image uploaded' });
    }

    // Need avatarPublicId (select:false) to clean up the old image.
    const user = await User.findById(req.user.userId).select('+avatarPublicId');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const result = await uploadBuffer(req.file.buffer, {
      folder: 'avatars',
      transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
    });

    // Remove the previous avatar (best-effort) after the new one is stored.
    const previousPublicId = user.avatarPublicId;

    user.avatarUrl = result.url;
    user.avatarPublicId = result.publicId;
    await user.save();

    // Track ownership so /api/media delete cannot be abused cross-user.
    await MediaAsset.findOneAndUpdate(
      { publicId: result.publicId },
      {
        publicId: result.publicId,
        url: result.url,
        folder: 'avatars',
        uploadedBy: user._id,
      },
      { upsert: true, new: true }
    );

    if (previousPublicId) {
      deleteAsset(previousPublicId).catch(() => {});
      MediaAsset.deleteOne({ publicId: previousPublicId }).catch(() => {});
    }

    res.json({
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Avatar update failed' });
  }
};

module.exports = { getProfile, updateProfile, updateAvatar };
