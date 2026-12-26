'use strict';

const express = require('express');
const { createSwipesController } = require('../controllers/swipesController');

/** Router for /swipes. Auth runs before the controller. */
function createSwipesRouter(authMiddleware, controller = createSwipesController()) {
  const router = express.Router();
  router.post('/', authMiddleware, controller.swipe);
  return router;
}

module.exports = { createSwipesRouter };
