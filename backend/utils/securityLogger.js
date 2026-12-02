/**
 * Structured security-event logger.
 *
 * - Always writes a machine-parseable JSON line to stderr (so log shippers /
 *   CloudWatch / Datadog can alert without app-level integrations).
 * - Optionally POSTs to SECURITY_ALERT_WEBHOOK for high-severity events
 *   (signature failures, locked-account access, IDOR denials).
 *
 * Never log secrets, tokens, full request bodies, or raw signatures.
 */

const SEVERITY = Object.freeze({
  info: 'info',
  warn: 'warn',
  high: 'high',
  critical: 'critical',
});

const ALERT_SEVERITIES = new Set([SEVERITY.high, SEVERITY.critical]);

/**
 * @param {string} event  Stable event name, e.g. 'payment.webhook.invalid_signature'
 * @param {object} [details]
 * @param {'info'|'warn'|'high'|'critical'} [severity='warn']
 */
const logSecurityEvent = (event, details = {}, severity = SEVERITY.warn) => {
  const entry = {
    ts: new Date().toISOString(),
    type: 'security',
    severity,
    event,
    ...sanitize(details),
  };

  // Structured line for log aggregation
  // eslint-disable-next-line no-console
  console.error(JSON.stringify(entry));

  if (ALERT_SEVERITIES.has(severity)) {
    fireAlert(entry).catch(() => {
      /* never throw from logging */
    });
  }
};

const SENSITIVE_KEYS = /^(password|token|secret|authorization|signature|refresh|cookie|hash)$/i;

const sanitize = (obj) => {
  if (!obj || typeof obj !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.test(k)) {
      out[k] = '[redacted]';
      continue;
    }
    if (v == null) {
      out[k] = v;
    } else if (typeof v === 'string') {
      out[k] = v.length > 500 ? `${v.slice(0, 500)}…` : v;
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    } else if (Array.isArray(v)) {
      out[k] = v.slice(0, 20).map((item) =>
        typeof item === 'object' ? '[object]' : item
      );
    } else if (typeof v === 'object') {
      // Shallow only — avoid dumping nested request objects
      out[k] = Object.keys(v).slice(0, 20);
    } else {
      out[k] = String(v);
    }
  }
  return out;
};

const fireAlert = async (entry) => {
  const url = process.env.SECURITY_ALERT_WEBHOOK;
  if (!url) return;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: `[VoyagerAI security] ${entry.severity}: ${entry.event}`,
        ...entry,
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Request-scoped helper: pick safe identity fields for logs.
 */
const requestMeta = (req) => ({
  ip: req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress,
  method: req.method,
  path: req.originalUrl || req.url,
  userId: req.user?.userId,
  userAgent: typeof req.headers['user-agent'] === 'string'
    ? req.headers['user-agent'].slice(0, 200)
    : undefined,
});

module.exports = {
  logSecurityEvent,
  requestMeta,
  SEVERITY,
};
