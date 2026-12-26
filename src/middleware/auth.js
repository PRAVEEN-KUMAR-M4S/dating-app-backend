'use strict';

const { getFirebaseAuth } = require('../config/firebase');
const { unauthorized } = require('./errors');

/**
 * Verify the Bearer Firebase ID token and attach only the uid to the request.
 * Missing, malformed or invalid tokens get 401.
 */
function createAuthMiddleware({ verifyIdToken } = {}) {
  const verify = verifyIdToken || ((idToken) => getFirebaseAuth().verifyIdToken(idToken));

  return async function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (typeof header !== 'string') {
      next(unauthorized());
      return;
    }

    const parts = header.trim().split(/\s+/);
    const scheme = parts[0];
    const token = parts.slice(1).join('');
    if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
      next(unauthorized());
      return;
    }

    try {
      const decoded = await verify(token);
      if (!decoded || typeof decoded.uid !== 'string' || decoded.uid === '') {
        next(unauthorized());
        return;
      }
      req.user = { uid: decoded.uid };
      next();
    } catch (error) {
      next(unauthorized());
    }
  };
}

module.exports = { createAuthMiddleware };
