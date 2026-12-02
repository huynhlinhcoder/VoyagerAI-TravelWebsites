const crypto = require('crypto');
const Transaction = require('../models/Transaction');
const GuideTour = require('../models/GuideTour');
const TourRegistration = require('../models/TourRegistration');
const { sendNotification } = require('./notificationService');
const { logSecurityEvent, SEVERITY } = require('../utils/securityLogger');

const PLANS = {
  basic: { price: 99000, label: 'Basic', tripsPerMonth: 5 },
  premium: { price: 249000, label: 'Premium', tripsPerMonth: 20 },
  pro: { price: 499000, label: 'Pro', tripsPerMonth: -1 },
};

/**
 * Timing-safe string compare for HMAC signatures.
 */
const safeEqual = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

/**
 * Create a subscription payment transaction and return gateway redirect URL.
 */
const createPayment = async ({ userId, plan, gateway = 'vnpay' }) => {
  const planInfo = PLANS[plan];
  if (!planInfo) throw new Error(`Invalid plan: ${plan}`);

  const transaction = await Transaction.create({
    user: userId,
    type: 'subscription',
    plan,
    amount: planInfo.price,
    currency: 'VND',
    gateway,
    status: 'pending',
    expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 min
  });

  return { transaction, redirectUrl: buildRedirectUrl(gateway, transaction) };
};

/**
 * Create a TOUR escrow payment (T53). The platform is always the payment
 * intermediary: user → platform → guide, never user → guide directly. The
 * amount is the server-computed total (numSeats * pricePerPersonVnd snapshot),
 * never a client-supplied figure. A signed webhook later confirms the linked
 * TourRegistration.
 */
const createTourPayment = async ({ userId, registrationId, amount, gateway = 'vnpay' }) => {
  if (!(amount > 0)) throw new Error('Invalid tour payment amount');

  const transaction = await Transaction.create({
    user: userId,
    type: 'tour',
    relatedModel: 'TourRegistration',
    relatedId: registrationId,
    amount,
    currency: 'VND',
    gateway,
    status: 'pending',
    expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 min
  });

  return { transaction, redirectUrl: buildRedirectUrl(gateway, transaction) };
};

const buildRedirectUrl = (gateway, transaction) => {
  switch (gateway) {
    case 'vnpay':
      return buildVnPayUrl(transaction);
    case 'momo':
      return buildMomoUrl(transaction);
    default:
      throw new Error(`Unsupported gateway: ${gateway}`);
  }
};

const TERMINAL_STATUSES = ['completed', 'failed', 'expired', 'refunded'];

/**
 * Guarded transaction state machine. A single choke point that every webhook
 * result flows through so the transition rules live in one place:
 *
 *  - Terminal statuses (completed/failed/expired/refunded) are NEVER re-flipped.
 *    This makes webhooks idempotent — a replayed success stays completed, and a
 *    late "failed" cannot undo an already-completed payment (replay/spoof guard).
 *  - On success we assert the gateway-reported amount matches the server-stored
 *    amount (money-tampering guard) before marking completed.
 *
 * Returns { changed } — false means the call was a no-op (already terminal).
 */
const applyTransactionResult = (
  transaction,
  { success, gatewayTransactionId, responseCode, paidAmount } = {}
) => {
  if (TERMINAL_STATUSES.includes(transaction.status)) {
    return { changed: false, status: transaction.status };
  }

  if (success) {
    // paidAmount must be normalized by the caller to the SAME unit as
    // transaction.amount (VND) — VNPay reports amount*100, MoMo reports raw VND,
    // so each webhook divides/uses as needed before calling. A mismatch here
    // means the gateway-reported figure was tampered with.
    if (paidAmount == null || Number.isNaN(Number(paidAmount))) {
      throw new Error('Missing gateway paid amount');
    }
    if (Number(paidAmount) !== transaction.amount) {
      throw new Error(
        `Amount mismatch: gateway ${paidAmount} vs expected ${transaction.amount}`
      );
    }
    transaction.status = 'completed';
    transaction.paidAt = new Date();
    if (gatewayTransactionId) transaction.gatewayTransactionId = gatewayTransactionId;
  } else {
    transaction.status = 'failed';
    transaction.metadata = { ...transaction.metadata, responseCode };
  }

  return { changed: true, status: transaction.status };
};

/**
 * Persist webhook result and settle linked tour registration only when status
 * actually changed (idempotent replays skip settlement side-effects).
 * Amount-mismatch / missing paidAmount are treated as high-severity security
 * events (possible money-tampering) and never mark the transaction completed.
 */
const commitWebhookResult = async (transaction, result, meta = {}) => {
  try {
    const { changed, status } = applyTransactionResult(transaction, result);
    if (changed) {
      await transaction.save();
      await settleTourRegistration(transaction, status === 'completed');

      const outcomeText = status === 'completed'
        ? 'đã hoàn tất thành công'
        : 'thất bại hoặc đã hết hạn';
      await sendNotification({
        userId: transaction.user,
        type: 'payment',
        subject: status === 'completed' ? 'Thanh toán thành công' : 'Thanh toán không thành công',
        body: status === 'completed'
          ? `Giao dịch ${transaction.type === 'tour' ? 'đăng ký tour' : 'gói thành viên'} của bạn ${outcomeText}. Bạn có thể tiếp tục sử dụng dịch vụ ngay.`
          : `Giao dịch ${transaction.type === 'tour' ? 'đăng ký tour' : 'gói thành viên'} của bạn ${outcomeText}. Vui lòng thử lại hoặc liên hệ hỗ trợ nếu cần.`,
        channel: 'both',
        link: '/payment/result',
        metadata: {
          category: 'payment_result',
          transactionId: String(transaction._id),
          status,
        },
      });
    }
    return transaction;
  } catch (err) {
    const msg = err && err.message ? String(err.message) : '';
    if (msg.startsWith('Amount mismatch') || msg === 'Missing gateway paid amount') {
      logSecurityEvent(
        'payment.webhook.amount_mismatch',
        {
          gateway: transaction.gateway,
          txnId: String(transaction._id),
          expected: transaction.amount,
          paidAmount: result?.paidAmount,
          reason: msg.startsWith('Amount mismatch') ? 'amount_mismatch' : 'missing_paid_amount',
          ...meta,
        },
        SEVERITY.high
      );
      err.status = 400;
      err.code = 'amount_mismatch';
    }
    throw err;
  }
};

/**
 * Expire a single pending transaction whose expiresAt has passed. Releases any
 * reserved tour seats via settleTourRegistration(...false). No-op for anything
 * that is not a still-pending, past-expiry transaction. Persists if it changes.
 * Returns the (possibly updated) transaction.
 */
const expireIfPast = async (transaction) => {
  if (!transaction) return transaction;
  if (transaction.status !== 'pending') return transaction;
  if (!transaction.expiresAt || transaction.expiresAt.getTime() > Date.now()) {
    return transaction;
  }

  transaction.status = 'expired';
  await transaction.save();
  await settleTourRegistration(transaction, false);
  return transaction;
};

/**
 * Sweep all pending transactions past their expiry. Callable manually or from a
 * cron wrapper (jobs/expireTransactionsJob.js).
 */
const sweepExpiredTransactions = async () => {
  const stale = await Transaction.find({
    status: 'pending',
    expiresAt: { $lt: new Date() },
  });

  let expired = 0;
  let seatsReleased = 0;
  for (const txn of stale) {
    const wasTour = txn.type === 'tour' && txn.relatedId;
    await expireIfPast(txn);
    if (txn.status === 'expired') {
      expired++;
      if (wasTour) seatsReleased++;
    }
  }
  return { expired, seatsReleased };
};

/**
 * Verify and process webhook from payment gateway.
 * meta: optional { ip, path } for security logging — never trust client identity.
 */
const handleWebhook = async (gateway, body, headers, meta = {}) => {
  switch (gateway) {
    case 'vnpay':
      return handleVnPayWebhook(body, meta);
    case 'momo':
      return handleMomoWebhook(body, headers, meta);
    default: {
      const err = new Error(`Unknown gateway: ${gateway}`);
      err.status = 400;
      throw err;
    }
  }
};

/**
 * Settle the TourRegistration linked to a tour Transaction once the gateway
 * result is known (T53). Seats were already reserved atomically at registration
 * time, so on success we only flip the registration to `confirmed`; on
 * failure/expiry we release the reserved seats back to the scheduled date and
 * cancel the registration. No-op for non-tour transactions.
 */
const settleTourRegistration = async (transaction, success) => {
  if (transaction.type !== 'tour' || !transaction.relatedId) return;

  const registration = await TourRegistration.findById(transaction.relatedId);
  if (!registration) return;

  // Idempotency guard — a webhook may be delivered more than once.
  if (registration.status !== 'pending_payment') return;

  if (success) {
    registration.status = 'confirmed';
    await registration.save();
    return;
  }

  // Payment failed/expired: release the seats we reserved atomically.
  await GuideTour.updateOne(
    { _id: registration.tour, 'scheduledDates._id': registration.scheduledDateId },
    { $inc: { 'scheduledDates.$.seatsBooked': -registration.numSeats } }
  );
  registration.status = 'cancelled';
  registration.cancelledAt = new Date();
  registration.cancelReason = 'Payment not completed';
  await registration.save();
};

/**
 * Build VNPay payment URL.
 */
const buildVnPayUrl = (transaction) => {
  const vnpUrl = process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
  const tmnCode = process.env.VNPAY_TMN_CODE || '';
  const secretKey = process.env.VNPAY_SECRET_KEY || '';
  const returnUrl = process.env.VNPAY_RETURN_URL || 'http://localhost:5173/payment/result';

  if (!tmnCode || !secretKey) {
    throw new Error('VNPay is not configured');
  }

  const params = new URLSearchParams();
  params.set('vnp_Version', '2.1.0');
  params.set('vnp_Command', 'pay');
  params.set('vnp_TmnCode', tmnCode);
  params.set('vnp_Amount', String(transaction.amount * 100));
  params.set('vnp_CurrCode', 'VND');
  params.set('vnp_TxnRef', transaction._id.toString());
  const orderInfo =
    transaction.type === 'tour'
      ? `Tour registration ${transaction.relatedId}`
      : `Payment for ${transaction.plan} plan`;
  params.set('vnp_OrderInfo', orderInfo);
  params.set('vnp_OrderType', 'billpayment');
  params.set('vnp_Locale', 'vn');
  params.set('vnp_ReturnUrl', returnUrl);
  params.set('vnp_IpAddr', '127.0.0.1');
  params.set('vnp_CreateDate', formatVnPayDate(new Date()));

  // Sort params and sign
  const sortedParams = new URLSearchParams([...params.entries()].sort());
  const signData = sortedParams.toString();
  const hmac = crypto.createHmac('sha512', secretKey).update(signData).digest('hex');
  sortedParams.set('vnp_SecureHash', hmac);

  return `${vnpUrl}?${sortedParams.toString()}`;
};

/**
 * Handle VNPay IPN/return webhook.
 * Signature MUST verify before any DB mutation — forged callbacks are rejected.
 */
const handleVnPayWebhook = async (body, meta = {}) => {
  const secretKey = process.env.VNPAY_SECRET_KEY || '';
  if (!secretKey) {
    const err = new Error('VNPay is not configured');
    err.status = 503;
    err.code = 'gateway_not_configured';
    throw err;
  }

  const secureHash = body.vnp_SecureHash;
  if (!secureHash || typeof secureHash !== 'string') {
    logSecurityEvent(
      'payment.webhook.invalid_signature',
      { gateway: 'vnpay', reason: 'missing_hash', ...meta },
      SEVERITY.high
    );
    const err = new Error('Invalid VNPay signature');
    err.status = 400;
    err.code = 'invalid_signature';
    throw err;
  }

  // Remove hash fields for verification
  const params = { ...body };
  delete params.vnp_SecureHash;
  delete params.vnp_SecureHashType;

  const sortedParams = new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null)
      .map(([k, v]) => [k, String(v)])
      .sort(([a], [b]) => a.localeCompare(b))
  );
  const signData = sortedParams.toString();
  const checkHash = crypto
    .createHmac('sha512', secretKey)
    .update(Buffer.from(signData, 'utf-8'))
    .digest('hex');

  if (!safeEqual(checkHash, secureHash)) {
    logSecurityEvent(
      'payment.webhook.invalid_signature',
      { gateway: 'vnpay', reason: 'hmac_mismatch', txnRef: body.vnp_TxnRef, ...meta },
      SEVERITY.high
    );
    const err = new Error('Invalid VNPay signature');
    err.status = 400;
    err.code = 'invalid_signature';
    throw err;
  }

  const txnRef = body.vnp_TxnRef;
  const responseCode = body.vnp_ResponseCode;

  if (!txnRef || !/^[a-fA-F0-9]{24}$/.test(String(txnRef))) {
    const err = new Error('Invalid transaction reference');
    err.status = 400;
    err.code = 'invalid_txn_ref';
    throw err;
  }

  const transaction = await Transaction.findById(txnRef);
  if (!transaction) {
    const err = new Error('Transaction not found');
    err.status = 404;
    err.code = 'txn_not_found';
    throw err;
  }
  if (transaction.gateway !== 'vnpay') {
    logSecurityEvent(
      'payment.webhook.gateway_mismatch',
      { gateway: 'vnpay', expected: transaction.gateway, txnId: String(transaction._id), ...meta },
      SEVERITY.high
    );
    const err = new Error('Gateway mismatch');
    err.status = 400;
    err.code = 'gateway_mismatch';
    throw err;
  }

  // VNPay reports amount in VND * 100
  const paidAmount =
    body.vnp_Amount != null ? Number(body.vnp_Amount) / 100 : undefined;
  const success = responseCode === '00';

  // All status transitions go through applyTransactionResult (wired via commitWebhookResult).
  return commitWebhookResult(
    transaction,
    {
      success,
      gatewayTransactionId: body.vnp_TransactionNo,
      responseCode,
      // Amount is only enforced on success; failed payments may omit/zero amount.
      paidAmount: success ? paidAmount : undefined,
    },
    meta
  );
};

/**
 * Build MoMo payment URL (redirect). Requires partner credentials.
 */
const buildMomoUrl = (transaction) => {
  const partnerCode = process.env.MOMO_PARTNER_CODE || '';
  const accessKey = process.env.MOMO_ACCESS_KEY || '';
  const secretKey = process.env.MOMO_SECRET_KEY || '';
  const endpoint =
    process.env.MOMO_CREATE_URL ||
    'https://test-payment.momo.vn/v2/gateway/api/create';
  const redirectUrl =
    process.env.MOMO_REDIRECT_URL || 'http://localhost:5173/payment/result';
  const ipnUrl = process.env.MOMO_IPN_URL || 'http://localhost:5000/api/payments/webhook/momo';

  if (!partnerCode || !accessKey || !secretKey) {
    throw new Error('MoMo is not configured');
  }

  // Return a signed create payload URL placeholder for client redirect flow.
  // Full MoMo create is typically a server-side POST; expose ref for tracking.
  const orderId = transaction._id.toString();
  const requestId = orderId;
  const amount = String(transaction.amount);
  const orderInfo =
    transaction.type === 'tour'
      ? `Tour registration ${transaction.relatedId}`
      : `Payment for ${transaction.plan} plan`;
  const extraData = '';
  const requestType = 'captureWallet';

  const rawSignature = [
    `accessKey=${accessKey}`,
    `amount=${amount}`,
    `extraData=${extraData}`,
    `ipnUrl=${ipnUrl}`,
    `orderId=${orderId}`,
    `orderInfo=${orderInfo}`,
    `partnerCode=${partnerCode}`,
    `redirectUrl=${redirectUrl}`,
    `requestId=${requestId}`,
    `requestType=${requestType}`,
  ].join('&');

  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(rawSignature)
    .digest('hex');

  // Client should POST create; for now return endpoint + signed fields as query
  // so integration can complete without accepting unsigned webhooks.
  const params = new URLSearchParams({
    partnerCode,
    accessKey,
    requestId,
    amount,
    orderId,
    orderInfo,
    redirectUrl,
    ipnUrl,
    extraData,
    requestType,
    signature,
    endpoint,
  });
  return `${endpoint}?${params.toString()}`;
};

/**
 * Build MoMo IPN raw signature string (official field order).
 * https://developers.momo.vn/v3/docs/payment/api/result-handling/notification
 */
const buildMomoIpnRawSignature = (body, accessKey) => {
  const {
    amount = '',
    extraData = '',
    message = '',
    orderId = '',
    orderInfo = '',
    orderType = '',
    partnerCode = '',
    payType = '',
    requestId = '',
    responseTime = '',
    resultCode = '',
    transId = '',
  } = body;

  return [
    `accessKey=${accessKey}`,
    `amount=${amount}`,
    `extraData=${extraData}`,
    `message=${message}`,
    `orderId=${orderId}`,
    `orderInfo=${orderInfo}`,
    `orderType=${orderType}`,
    `partnerCode=${partnerCode}`,
    `payType=${payType}`,
    `requestId=${requestId}`,
    `responseTime=${responseTime}`,
    `resultCode=${resultCode}`,
    `transId=${transId}`,
  ].join('&');
};

/**
 * Handle MoMo IPN webhook — requires valid HMAC-SHA256 signature.
 * Rejects entirely when credentials are missing (no placeholder / dev bypass).
 * Forged or unsigned callbacks never mutate transaction state.
 */
const handleMomoWebhook = async (body = {}, headers = {}, meta = {}) => {
  const accessKey = process.env.MOMO_ACCESS_KEY || '';
  const secretKey = process.env.MOMO_SECRET_KEY || '';
  const partnerCode = process.env.MOMO_PARTNER_CODE || '';

  if (!accessKey || !secretKey || !partnerCode) {
    const err = new Error('MoMo is not configured');
    err.status = 503;
    err.code = 'gateway_not_configured';
    throw err;
  }

  // MoMo sends signature in body.signature (IPN JSON); some proxies use header.
  const signature =
    (typeof body.signature === 'string' && body.signature) ||
    (typeof headers['x-momo-signature'] === 'string' && headers['x-momo-signature']) ||
    '';

  if (!signature) {
    logSecurityEvent(
      'payment.webhook.invalid_signature',
      { gateway: 'momo', reason: 'missing_signature', orderId: body.orderId, ...meta },
      SEVERITY.high
    );
    const err = new Error('Invalid MoMo signature');
    err.status = 400;
    err.code = 'invalid_signature';
    throw err;
  }

  if (body.partnerCode && body.partnerCode !== partnerCode) {
    logSecurityEvent(
      'payment.webhook.invalid_partner',
      { gateway: 'momo', partnerCode: body.partnerCode, ...meta },
      SEVERITY.high
    );
    const err = new Error('Invalid MoMo partner');
    err.status = 400;
    err.code = 'invalid_partner';
    throw err;
  }

  const raw = buildMomoIpnRawSignature(body, accessKey);
  const expected = crypto.createHmac('sha256', secretKey).update(raw).digest('hex');

  if (!safeEqual(expected, signature)) {
    logSecurityEvent(
      'payment.webhook.invalid_signature',
      { gateway: 'momo', reason: 'hmac_mismatch', orderId: body.orderId, ...meta },
      SEVERITY.high
    );
    const err = new Error('Invalid MoMo signature');
    err.status = 400;
    err.code = 'invalid_signature';
    throw err;
  }

  const txnRef = body.orderId;
  if (!txnRef || !/^[a-fA-F0-9]{24}$/.test(String(txnRef))) {
    const err = new Error('Missing or invalid orderId');
    err.status = 400;
    err.code = 'invalid_txn_ref';
    throw err;
  }

  const transaction = await Transaction.findById(txnRef);
  if (!transaction) {
    const err = new Error('Transaction not found');
    err.status = 404;
    err.code = 'txn_not_found';
    throw err;
  }
  if (transaction.gateway !== 'momo') {
    logSecurityEvent(
      'payment.webhook.gateway_mismatch',
      { gateway: 'momo', expected: transaction.gateway, txnId: String(transaction._id), ...meta },
      SEVERITY.high
    );
    const err = new Error('Gateway mismatch');
    err.status = 400;
    err.code = 'gateway_mismatch';
    throw err;
  }

  const resultCode = Number(body.resultCode);
  const success = resultCode === 0;
  const paidAmount = body.amount != null ? Number(body.amount) : undefined;

  // All status transitions go through applyTransactionResult (wired via commitWebhookResult).
  return commitWebhookResult(
    transaction,
    {
      success,
      gatewayTransactionId: body.transId != null ? String(body.transId) : undefined,
      responseCode: body.resultCode,
      paidAmount: success ? paidAmount : undefined,
    },
    meta
  );
};

const formatVnPayDate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const mi = String(date.getMinutes()).padStart(2, '0');
  const s = String(date.getSeconds()).padStart(2, '0');
  return `${y}${m}${d}${h}${mi}${s}`;
};

const getPlans = () => PLANS;

module.exports = {
  createPayment,
  createTourPayment,
  handleWebhook,
  getPlans,
  sweepExpiredTransactions,
  applyTransactionResult,
  // Exported for unit tests / signature verification helpers
  safeEqual,
  buildMomoIpnRawSignature,
};
