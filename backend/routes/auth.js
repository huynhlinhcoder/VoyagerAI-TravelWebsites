const express = require('express');
const router = express.Router();
const { register, login, refresh, logout, getMe, verifyEmail, resendVerification } = require('../controllers/authController');
const auth = require('../middleware/auth');
const { authLimiter, verificationEmailLimiter, verificationTokenLimiter } = require('../middleware/rateLimit');
const { validate, registerRules, loginRules } = require('../middleware/validate');

router.post('/register', authLimiter, registerRules, validate, register);
router.post('/login', authLimiter, loginRules, validate, login);
// Refresh is also credential-like — rate-limit to slow token stuffing.
router.post('/refresh', authLimiter, refresh);
router.post('/logout', logout);
router.get('/me', auth, getMe);
router.post('/verify-email', verificationTokenLimiter, verifyEmail);
router.post('/resend-verification', auth, verificationEmailLimiter, resendVerification);

module.exports = router;
