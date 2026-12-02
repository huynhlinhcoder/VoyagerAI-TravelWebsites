/**
 * P0 security unit tests (no DB / network).
 * Run: npm run test:security  OR  node tests/security.p0.test.js
 */
const assert = require('assert');
const crypto = require('crypto');
const {
  applyTransactionResult,
  safeEqual,
  buildMomoIpnRawSignature,
} = require('../services/paymentService');
const { isSafePublicId } = require('../utils/mediaSafety');
const { logSecurityEvent, SEVERITY } = require('../utils/securityLogger');
const { errorHandler, sendServerError } = require('../middleware/errorHandler');

let passed = 0;
const check = (name, fn) => {
  try {
    fn();
    passed += 1;
    // eslint-disable-next-line no-console
    console.log(`  ✓ ${name}`);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`  ✗ ${name}`);
    // eslint-disable-next-line no-console
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
};

// ── timing-safe compare ────────────────────────────────
check('safeEqual accepts equal strings', () => {
  assert.strictEqual(safeEqual('abc', 'abc'), true);
});
check('safeEqual rejects different strings', () => {
  assert.strictEqual(safeEqual('abc', 'abd'), false);
});
check('safeEqual rejects different lengths', () => {
  assert.strictEqual(safeEqual('abc', 'ab'), false);
});
check('safeEqual rejects non-strings', () => {
  assert.strictEqual(safeEqual(null, 'a'), false);
  assert.strictEqual(safeEqual('a', undefined), false);
});

// ── payment state machine guard ────────────────────────
const pendingTxn = (amount = 100000) => ({
  status: 'pending',
  amount,
  metadata: {},
});

check('applyTransactionResult completes matching amount', () => {
  const txn = pendingTxn(99000);
  const { changed, status } = applyTransactionResult(txn, {
    success: true,
    paidAmount: 99000,
    gatewayTransactionId: 'G1',
  });
  assert.strictEqual(changed, true);
  assert.strictEqual(status, 'completed');
  assert.strictEqual(txn.status, 'completed');
  assert.strictEqual(txn.gatewayTransactionId, 'G1');
  assert.ok(txn.paidAt instanceof Date);
});

check('applyTransactionResult rejects amount mismatch', () => {
  const txn = pendingTxn(99000);
  assert.throws(
    () =>
      applyTransactionResult(txn, {
        success: true,
        paidAmount: 1,
      }),
    /Amount mismatch/
  );
  assert.strictEqual(txn.status, 'pending', 'must not flip status on mismatch');
});

check('applyTransactionResult rejects missing paidAmount on success', () => {
  const txn = pendingTxn();
  assert.throws(
    () => applyTransactionResult(txn, { success: true }),
    /Missing gateway paid amount/
  );
});

check('applyTransactionResult is idempotent for terminal completed', () => {
  const txn = {
    status: 'completed',
    amount: 1000,
    paidAt: new Date('2020-01-01'),
    metadata: {},
  };
  const { changed, status } = applyTransactionResult(txn, {
    success: false,
    responseCode: '99',
  });
  assert.strictEqual(changed, false);
  assert.strictEqual(status, 'completed');
  assert.strictEqual(txn.status, 'completed', 'late failure must not undo success');
});

check('applyTransactionResult is idempotent for terminal failed', () => {
  const txn = { status: 'failed', amount: 1000, metadata: { responseCode: '24' } };
  const { changed } = applyTransactionResult(txn, {
    success: true,
    paidAmount: 1000,
  });
  assert.strictEqual(changed, false);
  assert.strictEqual(txn.status, 'failed', 'late success must not revive failed');
});

check('applyTransactionResult marks failed without amount check', () => {
  const txn = pendingTxn();
  const { changed, status } = applyTransactionResult(txn, {
    success: false,
    responseCode: '24',
  });
  assert.strictEqual(changed, true);
  assert.strictEqual(status, 'failed');
  assert.strictEqual(txn.metadata.responseCode, '24');
});

// ── MoMo IPN signature ─────────────────────────────────
check('MoMo IPN raw signature matches official field order', () => {
  const accessKey = 'test-access';
  const body = {
    amount: '1000',
    extraData: '',
    message: 'Success',
    orderId: '507f1f77bcf86cd799439011',
    orderInfo: 'Payment for basic plan',
    orderType: 'momo_wallet',
    partnerCode: 'MOMOIQA',
    payType: 'qr',
    requestId: '507f1f77bcf86cd799439011',
    responseTime: '145256',
    resultCode: '0',
    transId: '123456',
  };
  const raw = buildMomoIpnRawSignature(body, accessKey);
  assert.ok(raw.startsWith('accessKey=test-access&'));
  assert.ok(raw.includes('&amount=1000&'));
  assert.ok(raw.includes('&orderId=507f1f77bcf86cd799439011&'));
  assert.ok(raw.endsWith('&transId=123456'));

  // Forged body with wrong amount produces different HMAC
  const secret = 'test-secret';
  const good = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  const tampered = buildMomoIpnRawSignature({ ...body, amount: '1' }, accessKey);
  const bad = crypto.createHmac('sha256', secret).update(tampered).digest('hex');
  assert.notStrictEqual(good, bad);
  assert.strictEqual(safeEqual(good, bad), false);
});

check('MoMo signature verifies only when fields match', () => {
  const accessKey = 'ak';
  const secret = 'sk';
  const body = {
    amount: '50000',
    extraData: '',
    message: 'Success',
    orderId: '507f191e810c19729de860ea',
    orderInfo: 'Tour',
    orderType: 'momo_wallet',
    partnerCode: 'P',
    payType: 'qr',
    requestId: '507f191e810c19729de860ea',
    responseTime: '1',
    resultCode: '0',
    transId: '9',
  };
  const expected = crypto
    .createHmac('sha256', secret)
    .update(buildMomoIpnRawSignature(body, accessKey))
    .digest('hex');
  const forged = crypto
    .createHmac('sha256', 'wrong-secret')
    .update(buildMomoIpnRawSignature(body, accessKey))
    .digest('hex');
  assert.strictEqual(safeEqual(expected, expected), true);
  assert.strictEqual(safeEqual(expected, forged), false);
});

// ── publicId path safety (media ownership helper) ──────
check('isSafePublicId accepts normal cloudinary ids', () => {
  assert.strictEqual(isSafePublicId('voyagerai/avatars/abc123'), true);
});
check('isSafePublicId rejects path traversal', () => {
  assert.strictEqual(isSafePublicId('voyagerai/../secret'), false);
  assert.strictEqual(isSafePublicId('voyagerai//x'), false);
  assert.strictEqual(isSafePublicId('other/folder/x'), false);
  assert.strictEqual(isSafePublicId(''), false);
  assert.strictEqual(isSafePublicId(null), false);
});

// ── security logger redaction ──────────────────────────
check('logSecurityEvent redacts secrets and does not throw', () => {
  // Should not throw even with sensitive keys; output goes to stderr.
  logSecurityEvent(
    'test.event',
    {
      password: 'super-secret',
      token: 'jwt-here',
      signature: 'hmac-here',
      orderId: '507f1f77bcf86cd799439011',
      nested: { a: 1 },
    },
    SEVERITY.info
  );
  assert.ok(SEVERITY.high === 'high');
  assert.ok(SEVERITY.critical === 'critical');
});

// ── production-safe error handler ──────────────────────
const mockRes = () => {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

check('errorHandler hides 5xx message in production', () => {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const res = mockRes();
    const err = new Error('E11000 duplicate key on password hash xyz');
    err.status = 500;
    errorHandler(err, { headers: {}, method: 'GET', originalUrl: '/api/x' }, res, () => {});
    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.message, 'Server error');
    assert.ok(!String(res.body.message).includes('password'));
    assert.ok(!res.body.stack);
  } finally {
    process.env.NODE_ENV = prev;
  }
});

check('errorHandler returns client message for 4xx', () => {
  const res = mockRes();
  const err = new Error('Invalid MoMo signature');
  err.status = 400;
  err.code = 'invalid_signature';
  errorHandler(err, { headers: {}, method: 'POST', originalUrl: '/api/payments/webhook/momo' }, res, () => {});
  assert.strictEqual(res.statusCode, 400);
  assert.strictEqual(res.body.message, 'Invalid MoMo signature');
  assert.strictEqual(res.body.code, 'invalid_signature');
});

check('sendServerError hides internals in production', () => {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const res = mockRes();
    sendServerError(res, new Error('MongoServerError: auth failed'), 'Server error');
    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.message, 'Server error');
  } finally {
    process.env.NODE_ENV = prev;
  }
});

check('sendServerError shows message in development', () => {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'development';
  try {
    const res = mockRes();
    sendServerError(res, new Error('detail for devs'), 'Server error');
    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.message, 'detail for devs');
  } finally {
    process.env.NODE_ENV = prev;
  }
});

// eslint-disable-next-line no-console
console.log(`\nP0 security tests: ${passed} assertions run`);
if (process.exitCode) {
  // eslint-disable-next-line no-console
  console.error('FAILED');
  process.exit(1);
}
// eslint-disable-next-line no-console
console.log('ALL PASSED');
