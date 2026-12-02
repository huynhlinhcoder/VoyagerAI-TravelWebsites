const MediaAsset = require('../models/MediaAsset');
const User = require('../models/User');
const { uploadBuffer, deleteAsset } = require('../services/mediaService');
const { logSecurityEvent, requestMeta, SEVERITY } = require('../utils/securityLogger');
const { sendServerError } = require('../middleware/errorHandler');
const { isSafePublicId } = require('../utils/mediaSafety');

/**
 * Generic media upload endpoint. Accepts a single image (multer memory storage)
 * and streams it to Cloudinary. Records ownership so only the uploader (or admin)
 * can delete.
 *
 * POST /api/media/upload?folder=reviews
 */
const uploadMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const folder =
      (typeof req.query.folder === 'string' && req.query.folder) ||
      (typeof req.body.folder === 'string' && req.body.folder) ||
      '';
    const allowedFolders = [
      'avatars',
      'places',
      'events',
      'receipts',
      'guides',
      'reviews',
      'tours',
      'misc',
    ];
    const safeFolder = allowedFolders.includes(folder) ? folder : 'misc';

    const result = await uploadBuffer(req.file.buffer, { folder: safeFolder });

    await MediaAsset.create({
      publicId: result.publicId,
      url: result.url,
      folder: safeFolder,
      uploadedBy: req.user.userId,
    });

    res.status(201).json({
      url: result.url,
      publicId: result.publicId,
    });
  } catch (error) {
    return sendServerError(res, error, 'Upload failed');
  }
};

/**
 * Delete an asset by publicId. Only the original uploader or an admin may delete.
 * Also allows a user to delete their own avatar publicId (path outside MediaAsset).
 *
 * DELETE /api/media  body/query: { publicId }
 */
const removeMedia = async (req, res) => {
  try {
    const publicId = req.body.publicId || req.query.publicId;
    if (!publicId || typeof publicId !== 'string') {
      return res.status(400).json({ message: 'publicId is required' });
    }
    if (!isSafePublicId(publicId)) {
      return res.status(400).json({ message: 'Invalid publicId' });
    }

    const isAdmin = req.user.role === 'admin';
    const asset = await MediaAsset.findOne({ publicId });

    if (asset) {
      if (asset.uploadedBy.toString() !== req.user.userId && !isAdmin) {
        logSecurityEvent(
          'media.delete.idor_denied',
          { ...requestMeta(req), publicId },
          SEVERITY.high
        );
        return res.status(403).json({ message: 'Access denied' });
      }
      await deleteAsset(publicId);
      await asset.deleteOne();
      return res.json({ message: 'Media deleted' });
    }

    // Avatar uploaded via /users/me/avatar may not have a MediaAsset row (legacy).
    if (publicId.startsWith('voyagerai/avatars/')) {
      const user = await User.findById(req.user.userId).select('+avatarPublicId');
      const isOwnAvatar = user && user.avatarPublicId === publicId;

      if (!isOwnAvatar && !isAdmin) {
        logSecurityEvent(
          'media.delete.idor_denied',
          { ...requestMeta(req), publicId, kind: 'avatar' },
          SEVERITY.high
        );
        return res.status(403).json({ message: 'Access denied' });
      }

      await deleteAsset(publicId);

      if (isOwnAvatar) {
        user.avatarPublicId = '';
        user.avatarUrl = '';
        await user.save();
      }

      return res.json({ message: 'Media deleted' });
    }

    // No ownership record — deny (do not allow arbitrary Cloudinary deletes).
    logSecurityEvent(
      'media.delete.unowned_denied',
      { ...requestMeta(req), publicId },
      SEVERITY.high
    );
    return res.status(403).json({ message: 'Access denied' });
  } catch (error) {
    return sendServerError(res, error, 'Delete failed');
  }
};

module.exports = { uploadMedia, removeMedia };
