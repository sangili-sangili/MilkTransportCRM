const {
  UniqueConstraintError,
  ValidationError,
  ForeignKeyConstraintError,
} = require('sequelize');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

function normalizeError(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof UniqueConstraintError) {
    const fields = err.errors?.map((e) => e.path).filter(Boolean).join(', ') || 'field';
    return ApiError.conflict(`Duplicate value already exists for ${fields}`);
  }

  if (err instanceof ValidationError) {
    const details = err.errors?.map((e) => ({ field: e.path, message: e.message })) || [];
    return ApiError.badRequest(details[0]?.message || 'Validation failed', details);
  }

  if (err instanceof ForeignKeyConstraintError) {
    return ApiError.badRequest('Referenced record does not exist or cannot be deleted while in use');
  }

  if (err.name === 'TokenExpiredError') {
    return ApiError.unauthorized('Session expired. Please sign in again.');
  }

  if (err.name === 'JsonWebTokenError') {
    return ApiError.unauthorized('Invalid authentication token.');
  }

  return new ApiError(err.statusCode || 500, err.message || 'Internal Server Error');
}

function errorHandler(err, _req, res, _next) {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[API Error]', err);
  }

  const payload = {
    success: false,
    message: normalized.message,
  };

  if (normalized.details) {
    payload.details = normalized.details;
  }

  if (env.nodeEnv === 'development' && normalized.statusCode >= 500) {
    payload.stack = err.stack;
  }

  res.status(normalized.statusCode).json(payload);
}

module.exports = { notFound, errorHandler };
