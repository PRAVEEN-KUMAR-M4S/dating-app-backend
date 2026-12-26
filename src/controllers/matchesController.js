'use strict';

const { requireUid } = require('../utils/request');

/** Handles GET /matches. Takes the uid only from the verified token. */
function createMatchesController({ matchesService }) {
  return {
    async getMatches(req, res, next) {
      try {
        const uid = requireUid(req);
        const matches = await matchesService.listMatches(uid);
        res.status(200).json(matches);
      } catch (error) {
        next(error);
      }
    },
  };
}

module.exports = { createMatchesController };
