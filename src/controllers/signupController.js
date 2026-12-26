'use strict';

const { invalidArgument } = require('../utils/errors');
const { requireUid, requireJsonBody } = require('../utils/request');

/** Handles POST /signup/complete. Takes the uid only from the verified token. */
function createSignupController({ signupService }) {
  return {
    async completeSignup(req, res, next) {
      try {
        const uid = requireUid(req);
        const { dob } = requireJsonBody(req);
        if (typeof dob !== 'string' || dob.trim() === '') {
          throw invalidArgument('"dob" is required and must be a string in YYYY-MM-DD format.');
        }

        const result = await signupService.completeSignup({ uid, dob: dob.trim() });
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}

module.exports = { createSignupController };
