const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { webhookLimiter } = require('../middleware/rateLimit');
const {
  create,
  vnpayWebhook,
  momoWebhook,
  plans,
  myTransactions,
} = require('../controllers/paymentController');

// Public webhooks — no auth (gateway calls these). Signature verified inside
// paymentService; rate-limited to slow brute-force forgery attempts.
router.get('/webhook/vnpay', webhookLimiter, vnpayWebhook);
router.post('/webhook/vnpay', webhookLimiter, vnpayWebhook);
router.post('/webhook/momo', webhookLimiter, momoWebhook);

// Public: plans list
router.get('/plans', plans);

// Protected
router.post('/create', auth, create);
router.get('/my', auth, myTransactions);

module.exports = router;
