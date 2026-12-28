'use strict';

const { DomainError } = require('../utils/errors');
const { MAX_IMAGE_BYTES } = require('./upload');

const AUTH_MESSAGE = 'Missing or invalid authorization token.';
const INTERNAL_MESSAGE = 'Something went wrong.';

/** Errors that are safe to send to the client. */
class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function unauthorized() {
  return new ApiError(401, 'unauthorized', AUTH_MESSAGE);
}

/** Map service error codes to HTTP status codes and client error codes. */
const DOMAIN_ERROR_MAP = Object.freeze({
  unauthenticated: { status: 401, code: 'unauthorized', message: AUTH_MESSAGE },
  'invalid-argument': { status: 400, code: 'invalid_argument' },
  'failed-precondition': { status: 400, code: 'failed_precondition' },
  'not-found': { status: 404, code: 'not_found' },
});

function sendError(res, status, code, message) {
  res.status(status).json({ error: { code, message } });
}

/** Unknown route. */
function notFoundHandler(req, res) {
  sendError(res, 404, 'not_found', 'Resource not found.');
}

/**
 * Express error handler. Responses use { error: { code, message } }.
 * Internal details are logged on the server only.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ApiError) {
    sendError(res, err.status, err.code, err.message);
    return;
  }

  if (err instanceof DomainError && DOMAIN_ERROR_MAP[err.code]) {
    const mapped = DOMAIN_ERROR_MAP[err.code];
    sendError(res, mapped.status, mapped.code, mapped.message || err.message);
    return;
  }

  if (err && err.type === 'entity.parse.failed') {
    sendError(res, 400, 'invalid_json', 'Request body must be valid JSON.');
    return;
  }

  if (err && err.name === 'MulterError') {
    const maxMb = MAX_IMAGE_BYTES / (1024 * 1024);
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `Image is too large. Maximum size is ${maxMb} MB.`
        : 'Send one image in the "file" field.';
    sendError(res, 400, 'invalid_argument', message);
    return;
  }

  console.error('[kindred-api] Unhandled error:', err && err.message ? err.message : err);
  sendError(res, 500, 'internal', INTERNAL_MESSAGE);
}

module.exports = { ApiError, unauthorized, notFoundHandler, errorHandler };
