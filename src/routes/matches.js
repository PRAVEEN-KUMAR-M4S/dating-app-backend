'use strict';

const express = require('express');

/** Router for /matches. Auth runs before the controller. */
function createMatchesRouter(authMiddleware, controller) {
  const router = express.Router();
  router.get('/', authMiddleware, controller.getMatches);
  return router;
}

module.exports = { createMatchesRouter };
