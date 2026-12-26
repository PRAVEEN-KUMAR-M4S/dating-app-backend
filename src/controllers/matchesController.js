'use strict';

const { createDependencies } = require('../dependencies');

/** Handles GET /matches. Takes the uid only from the verified token. */
function createMatchesController({ matchesService } = {}) {
  let service = matchesService;
  const resolveService = () => {
    if (!service) service = createDependencies().services.matches;
    return service;
  };

  return {
    async getMatches(req, res, next) {
      try {
        const uid = req.user && req.user.uid;
        if (typeof uid !== 'string' || uid === '') {
          res.status(401).json({ error: { code: 'unauthorized', message: 'Missing or invalid authorization token.' } });
          return;
        }
        const matches = await resolveService().listMatches(uid);
        res.status(200).json(matches);
      } catch (error) {
        next(error);
      }
    },
  };
}

module.exports = { createMatchesController };
