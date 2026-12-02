const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { upload, handleUploadError } = require('../middleware/upload');
const { uploadMedia, removeMedia } = require('../controllers/mediaController');

// All media routes require auth
router.use(auth);

router.post('/upload', upload.single('image'), handleUploadError, uploadMedia);
router.delete('/', removeMedia);

module.exports = router;
