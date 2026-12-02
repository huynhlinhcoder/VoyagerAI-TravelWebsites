const { createPayment, handleWebhook, getPlans } = require('../services/paymentService');
const Transaction = require('../models/Transaction');
const { requestMeta } = require('../utils/securityLogger');
const { sendServerError } = require('../middleware/errorHandler');

// POST /api/payments/create
const create = async (req, res) => {
  try {
    const { plan, gateway } = req.body;

    if (!plan) {
      return res.status(400).json({ message: 'plan is required' });
    }

    const { transaction, redirectUrl } = await createPayment({
      userId: req.user.userId,
      plan,
      gateway: gateway || 'vnpay',
    });

    res.status(201).json({ transaction, redirectUrl });
  } catch (error) {
    // Safe client messages only — never leak gateway secrets / config state.
    const msg = error && error.message ? String(error.message) : '';
    if (msg.startsWith('Invalid plan') || msg.startsWith('Unsupported gateway')) {
      return res.status(400).json({ message: msg });
    }
    if (/not configured/i.test(msg)) {
      return res.status(503).json({ message: 'Payment gateway is unavailable' });
    }
    return sendServerError(res, error, 'Payment create failed');
  }
};

/**
 * Map internal webhook errors to gateway-friendly responses WITHOUT leaking
 * signature / amount details (forged callers must not learn why verification failed).
 */
const webhookFailResponse = (gateway, error, res) => {
  // Always log real reason server-side; response stays opaque.
  // eslint-disable-next-line no-console
  console.error('[webhook]', gateway, error?.code || error?.message);

  if (gateway === 'vnpay') {
    // VNPay IPN expects RspCode; 97 = invalid signature per their docs family
    const code =
      error.code === 'invalid_signature' || error.code === 'amount_mismatch' ? '97' : '99';
    return res.status(200).json({ RspCode: code, Message: 'Confirm Fail' });
  }
  // MoMo: acknowledge with non-zero resultCode, no internal reason
  return res.status(400).json({ resultCode: 1, message: 'Rejected' });
};

// GET|POST /api/payments/webhook/vnpay
const vnpayWebhook = async (req, res) => {
  try {
    // VNPay may deliver IPN as query (GET) or body (POST)
    const payload =
      req.method === 'POST' && req.body && Object.keys(req.body).length > 0
        ? req.body
        : req.query;
    await handleWebhook('vnpay', payload, req.headers, requestMeta(req));
    res.status(200).json({ RspCode: '00', Message: 'Confirm Success' });
  } catch (error) {
    webhookFailResponse('vnpay', error, res);
  }
};

// POST /api/payments/webhook/momo
const momoWebhook = async (req, res) => {
  try {
    await handleWebhook('momo', req.body || {}, req.headers, requestMeta(req));
    res.status(200).json({ resultCode: 0, message: 'Success' });
  } catch (error) {
    webhookFailResponse('momo', error, res);
  }
};

// GET /api/payments/plans
const plans = async (req, res) => {
  res.json({ plans: getPlans() });
};

// GET /api/payments/my
const myTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const transactions = await Transaction.find({ user: req.user.userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Transaction.countDocuments({ user: req.user.userId });
    res.json({ transactions, total, page: Number(page) });
  } catch (error) {
    return sendServerError(res, error);
  }
};

module.exports = { create, vnpayWebhook, momoWebhook, plans, myTransactions };
