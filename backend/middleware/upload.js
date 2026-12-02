const multer = require('multer');

/**
 * Multer configured with in-memory storage so file bytes are available as a
 * Buffer on req.file / req.files and can be streamed straight to Cloudinary via
 * mediaService — nothing is ever written to local disk.
 */

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per file

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const imageFileFilter = (req, file, cb) => {
  if (IMAGE_MIME_TYPES.has(file.mimetype)) {
    return cb(null, true);
  }
  cb(new Error('Only JPEG, PNG, or WEBP images are allowed'));
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: imageFileFilter,
});

/**
 * Express error handler that turns multer errors into clean 400 responses.
 * Mount AFTER the route that uses an upload middleware.
 */
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File too large (max 5 MB)'
        : err.code === 'LIMIT_UNEXPECTED_FILE'
        ? 'Unexpected file field'
        : err.message;
    return res.status(400).json({ message });
  }
  if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
};

module.exports = {
  upload,
  handleUploadError,
  MAX_FILE_SIZE,
};
