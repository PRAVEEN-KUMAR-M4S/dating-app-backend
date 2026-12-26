'use strict';

const { invalidArgument, unauthenticated } = require('../utils/errors');
const { createDependencies } = require('../dependencies');

/** Handles POST /signup/complete. Takes the uid only from the verified token. */
function createSignupController({ signupService } = {}) {
  let service = signupService;
  const getService = () => {
    if (!service) service = createDependencies().services.signup;
    return service;
  };

  return {
    async completeSignup(req, res, next) {
      try {
        const uid = req.user && req.user.uid;
        if (typeof uid !== 'string' || uid === '') {
          throw unauthenticated();
        }

        const body = req.body;
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw invalidArgument('Request body must be a JSON object.');
        }

        const { dob } = body;
        if (typeof dob !== 'string' || dob.trim() === '') {
          throw invalidArgument('"dob" is required and must be a string in YYYY-MM-DD format.');
        }

        const result = await getService().completeSignup({ uid, dob: dob.trim() });
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}

module.exports = { createSignupController };
