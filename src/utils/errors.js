'use strict';

/**
 * Errors thrown by services and controllers. The Express error middleware
 * maps them to HTTP status codes and response bodies.
 */
class DomainError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

/** Sign in is required. */
function unauthenticated(message = 'Sign in is required.') {
  return new DomainError('unauthenticated', message);
}

/** Bad or missing input. */
function invalidArgument(message = 'Invalid request.') {
  return new DomainError('invalid-argument', message);
}

/** The request is valid but the current state does not allow it. */
function failedPrecondition(message = 'Action not allowed.') {
  return new DomainError('failed-precondition', message);
}

/** The requested document does not exist. */
function notFound(message = 'Not found.') {
  return new DomainError('not-found', message);
}

/** Unexpected server error. The message must not contain internal details. */
function internal(message = 'Something went wrong.') {
  return new DomainError('internal', message);
}

module.exports = { DomainError, unauthenticated, invalidArgument, failedPrecondition, notFound, internal };
