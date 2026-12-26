'use strict';

const { DECISIONS } = require('../config/constants');
const { invalidArgument, unauthenticated } = require('../utils/errors');
const { createDependencies } = require('../dependencies');

/** Handles POST /swipes. Takes the uid only from the verified token. */
function createSwipesController({ swipeService } = {}) {
  let service = swipeService;
  const getService = () => {
    if (!service) service = createDependencies().services.swipe;
    return service;
  };

  return {
    async swipe(req, res, next) {
      try {
        const uid = req.user && req.user.uid;
        if (typeof uid !== 'string' || uid === '') {
          throw unauthenticated();
        }

        const body = req.body;
        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw invalidArgument('Request body must be a JSON object.');
        }

        const { targetId, decision } = body;
        if (typeof targetId !== 'string' || targetId.trim() === '') {
          throw invalidArgument('"targetId" is required and must be a non-empty string.');
        }
        if (decision !== DECISIONS.ACCEPT && decision !== DECISIONS.DECLINE) {
          throw invalidArgument('"decision" must be "accept" or "decline".');
        }

        const result = await getService().swipe({ uid, targetId: targetId.trim(), decision });
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}

module.exports = { createSwipesController };
