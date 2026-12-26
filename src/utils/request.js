'use strict';

const { invalidArgument, unauthenticated } = require('./errors');

/** Return the verified uid that the auth middleware put on the request. */
function requireUid(req) {
  const uid = req.user && req.user.uid;
  if (typeof uid !== 'string' || uid === '') {
    throw unauthenticated();
  }
  return uid;
}

/** Return the JSON body as an object, or throw a 400 error. */
function requireJsonBody(req) {
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw invalidArgument('Request body must be a JSON object.');
  }
  return body;
}

module.exports = { requireUid, requireJsonBody };
