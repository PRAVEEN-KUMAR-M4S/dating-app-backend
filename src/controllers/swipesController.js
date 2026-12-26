'use strict';

const { invalidArgument } = require('../utils/errors');
const { requireUid, requireJsonBody } = require('../utils/request');

/** Handles POST /swipes. Takes the uid only from the verified token. */
function createSwipesController({ swipeService }) {
  return {
    async swipe(req, res, next) {
      try {
        const uid = requireUid(req);
        const { targetId, decision } = requireJsonBody(req);
        if (typeof targetId !== 'string' || targetId.trim() === '') {
          throw invalidArgument('"targetId" is required and must be a non-empty string.');
        }

        const result = await swipeService.swipe({ uid, targetId, decision });
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}

module.exports = { createSwipesController };
