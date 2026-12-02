/**
 * Production-safe error handling.
 *
 * Controllers should prefer `next(err)` or throw; this middleware is the last
 * line of defense so raw stack traces / DB messages never reach clients in
 * production. Development still gets a short message for debugging.
 *
 * Controllers that catch locally should call `sendServerError(res, err)` instead
 * of embedding `error.message` in JSON (that pattern leaks internals in prod).
 */

const { logSecurityEvent, requestMeta, SEVERITY } = require('../utils/securityLogger');

const isProduction = () => process.env.NODE_ENV === 'production';

const notFound = (req, res, next) => {
  res.status(404).json({ message: 'Not found' });
};

/**
 * Safe 5xx response for controllers that catch errors locally.
 * Logs the real message server-side; clients only see a generic message in prod.
 */
const sendServerError = (res, err, genericMessage = 'Server error') => {
  // eslint-disable-next-line no-console
  console.error('[error]', {
    message: err?.message,
    stack: isProduction() ? undefined : err?.stack,
  });
  return res.status(500).json({
    message: isProduction() ? genericMessage : err?.message || genericMessage,
  });
};

// Express 5 recognizes 4-arg middleware as the error handler.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const status = Number(err.status || err.statusCode) || 500;

  if (status >= 500) {
    // eslint-disable-next-line no-console
    console.error('[error]', {
      ...requestMeta(req),
      message: err.message,
      stack: isProduction() ? undefined : err.stack,
    });
  }

  // Auth / access denials that bubble as errors — useful signal
  if (status === 401 || status === 403) {
    logSecurityEvent(
      status === 401 ? 'http.unauthorized' : 'http.forbidden',
      { ...requestMeta(req), reason: err.code || err.message },
      SEVERITY.info
    );
  }

  // Never leak internal details in production 5xx responses.
  if (status >= 500) {
    return res.status(status).json({
      message: isProduction() ? 'Server error' : err.message || 'Server error',
    });
  }

  // Client errors: message is OK, but never attach stack / raw mongoose dumps.
  const body = { message: err.message || 'Request failed' };
  if (err.code && typeof err.code === 'string') body.code = err.code;
  if (err.errors && !isProduction()) body.errors = err.errors;
  return res.status(status).json(body);
};

/**
 * Wrap an async route handler so rejections hit the error middleware
 * instead of hanging or dumping unhandledRejection noise.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = { notFound, errorHandler, asyncHandler, sendServerError };
