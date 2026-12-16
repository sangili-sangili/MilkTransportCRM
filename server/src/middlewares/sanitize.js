const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const SCRIPT_TAG_RE = /<\s*\/?\s*script[^>]*>/gi;
const INLINE_HANDLER_RE = /\bon\w+\s*=/gi;
const JS_PROTO_RE = /javascript\s*:/gi;

function cleanString(value) {
  return value
    .replace(CONTROL_CHARS_RE, '')
    .replace(SCRIPT_TAG_RE, '')
    .replace(INLINE_HANDLER_RE, '')
    .replace(JS_PROTO_RE, '')
    .trim();
}

function sanitizeValue(val, depth = 0) {
  if (depth > 12) return val;
  if (typeof val === 'string') return cleanString(val);
  if (Array.isArray(val)) return val.map((item) => sanitizeValue(item, depth + 1));
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      out[k] = sanitizeValue(v, depth + 1);
    }
    return out;
  }
  return val;
}

/**
 * Sanitizes req.body, req.query, and req.params against prototype pollution,
 * control characters, and basic XSS vectors before validation/handlers run.
 */
function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
}

module.exports = { sanitizeRequest, sanitizeValue };
