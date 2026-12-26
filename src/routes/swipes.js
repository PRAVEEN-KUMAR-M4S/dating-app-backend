'use strict';

const express = require('express');

/** Router for /swipes. Auth runs before the controller. */
function createSwipesRouter(authMiddleware, controller) {
  const router = express.Router();
  router.post('/', authMiddleware, controller.swipe);
  return router;
}

module.exports = { createSwipesRouter };
