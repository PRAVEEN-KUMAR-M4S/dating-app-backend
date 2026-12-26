'use strict';

const express = require('express');
const { createMatchesController } = require('../controllers/matchesController');

/** Router for /matches. Auth runs before the controller. */
function createMatchesRouter(authMiddleware, controller = createMatchesController()) {
  const router = express.Router();
  router.get('/', authMiddleware, controller.getMatches);
  return router;
}

module.exports = { createMatchesRouter };
