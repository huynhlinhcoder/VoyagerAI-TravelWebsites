const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { upload, handleUploadError } = require('../middleware/upload');
const { getProfile, updateProfile, updateAvatar } = require('../controllers/userController');

// All user profile routes require auth
router.use(auth);

router.get('/me', getProfile);
router.put('/me', updateProfile);
router.put('/me/avatar', upload.single('image'), handleUploadError, updateAvatar);

module.exports = router;
