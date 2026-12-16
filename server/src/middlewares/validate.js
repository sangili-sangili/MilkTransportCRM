const ApiError = require('../utils/ApiError');

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isEmpty(val) {
  return val === undefined || val === null || val === '';
}

function validateField(val, rule, path, errors, partial) {
  const label = rule.label || path;

  if (isEmpty(val)) {
    if (rule.required && !partial) {
      errors.push({ field: path, message: `${label} is required` });
    }
    return;
  }

  switch (rule.type) {
    case 'string':
    case 'email':
    case 'date': {
      if (typeof val !== 'string') {
        errors.push({ field: path, message: `${label} must be text` });
        return;
      }
      if (rule.minLength !== undefined && val.length < rule.minLength) {
        errors.push({ field: path, message: `${label} must be at least ${rule.minLength} characters` });
      }
      if (rule.maxLength !== undefined && val.length > rule.maxLength) {
        errors.push({ field: path, message: `${label} cannot exceed ${rule.maxLength} characters` });
      }
      if (rule.type === 'email' && !EMAIL_RE.test(val)) {
        errors.push({ field: path, message: `${label} must be a valid email (e.g. name@domain.com)` });
      }
      if (rule.type === 'date' && !DATE_RE.test(val)) {
        errors.push({ field: path, message: `${label} must use YYYY-MM-DD format` });
      }
      if (rule.pattern && !rule.pattern.test(val)) {
        errors.push({ field: path, message: rule.patternMessage || `${label} format is invalid` });
      }
      if (rule.enum && !rule.enum.includes(val)) {
        errors.push({ field: path, message: `${label} must be one of: ${rule.enum.join(', ')}` });
      }
      break;
    }

    case 'number':
    case 'integer': {
      const num = typeof val === 'number' ? val : Number(val);
      if (val === '' || typeof val === 'boolean' || Number.isNaN(num) || !Number.isFinite(num)) {
        errors.push({ field: path, message: `${label} must be a valid number` });
        return;
      }
      if (rule.type === 'integer' && !Number.isInteger(num)) {
        errors.push({ field: path, message: `${label} must be a whole number` });
      }
      if (rule.min !== undefined && num < rule.min) {
        errors.push({ field: path, message: `${label} must be at least ${rule.min}` });
      }
      if (rule.max !== undefined && num > rule.max) {
        errors.push({ field: path, message: `${label} cannot exceed ${rule.max}` });
      }
      break;
    }

    case 'boolean': {
      if (typeof val !== 'boolean') {
        errors.push({ field: path, message: `${label} must be true or false` });
      }
      break;
    }

    case 'array': {
      if (!Array.isArray(val)) {
        errors.push({ field: path, message: `${label} must be a list` });
        return;
      }
      if (rule.minItems !== undefined && val.length < rule.minItems) {
        errors.push({ field: path, message: `${label} must contain at least ${rule.minItems} item(s)` });
      }
      if (rule.maxItems !== undefined && val.length > rule.maxItems) {
        errors.push({ field: path, message: `${label} cannot exceed ${rule.maxItems} item(s)` });
      }
      if (rule.itemRule) {
        val.forEach((item, idx) => validateField(item, rule.itemRule, `${path}[${idx}]`, errors, false));
      }
      break;
    }

    case 'object': {
      if (typeof val !== 'object' || Array.isArray(val)) {
        errors.push({ field: path, message: `${label} must be an object` });
        return;
      }
      if (rule.fields) {
        for (const [subKey, subRule] of Object.entries(rule.fields)) {
          validateField(val[subKey], subRule, `${path}.${subKey}`, errors, partial);
        }
      }
      break;
    }

    default:
      break;
  }
}

function validateSchema(data, schema, { partial = false } = {}) {
  const errors = [];
  for (const [key, rule] of Object.entries(schema)) {
    validateField(data?.[key], rule, key, errors, partial);
  }
  return errors;
}

function validateBody(schema, options = {}) {
  return function validationMiddleware(req, _res, next) {
    const errors = validateSchema(req.body || {}, schema, options);
    if (errors.length > 0) {
      return next(ApiError.badRequest(errors[0].message, errors));
    }
    return next();
  };
}

module.exports = { validateBody, validateSchema };
