/**
 * T29 — lightweight locale middleware.
 * Reads locale from (in order): ?lang=, Accept-Language header, default 'vi'.
 * Attaches req.locale ('vi' | 'en') for AI prompts and responses.
 */

const SUPPORTED = new Set(['vi', 'en']);
const DEFAULT_LOCALE = 'vi';

const locale = (req, res, next) => {
  let lang =
    (typeof req.query.lang === 'string' && req.query.lang) ||
    (typeof req.headers['x-locale'] === 'string' && req.headers['x-locale']) ||
    '';

  if (!lang && req.headers['accept-language']) {
    // Take the first tag, e.g. "en-US,en;q=0.9,vi;q=0.8" → "en"
    const primary = String(req.headers['accept-language']).split(',')[0] || '';
    lang = primary.split('-')[0].trim().toLowerCase();
  }

  lang = String(lang).toLowerCase().slice(0, 2);
  req.locale = SUPPORTED.has(lang) ? lang : DEFAULT_LOCALE;
  res.setHeader('Content-Language', req.locale);
  next();
};

module.exports = locale;
