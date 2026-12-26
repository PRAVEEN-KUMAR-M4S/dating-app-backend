'use strict';

const { DomainError } = require('../utils/errors');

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
  return new ApiError(401, 'unauthorized', 'Missing or invalid authorization token.');
}

/** Map service error codes to HTTP status codes and client error codes. */
const DOMAIN_ERROR_MAP = Object.freeze({
  unauthenticated: { status: 401, code: 'unauthorized', message: 'Missing or invalid authorization token.' },
  'invalid-argument': { status: 400, code: 'invalid_argument' },
  'failed-precondition': { status: 400, code: 'failed_precondition' },
  'not-found': { status: 404, code: 'not_found' },
  internal: { status: 500, code: 'internal', message: 'Something went wrong.' },
});

/** Unknown route. */
function notFoundHandler(req, res) {
  res.status(404).json({ error: { code: 'not_found', message: 'Resource not found.' } });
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
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }

  if (err instanceof DomainError && DOMAIN_ERROR_MAP[err.code]) {
    const mapped = DOMAIN_ERROR_MAP[err.code];
    res.status(mapped.status).json({
      error: { code: mapped.code, message: mapped.message || err.message },
    });
    return;
  }

  if (err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'invalid_json', message: 'Request body must be valid JSON.' } });
    return;
  }

  console.error('[kindred-api] Unhandled error:', err && err.message ? err.message : err);
  res.status(500).json({ error: { code: 'internal', message: 'Something went wrong.' } });
}

module.exports = { ApiError, unauthorized, notFoundHandler, errorHandler };
