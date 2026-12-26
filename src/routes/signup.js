'use strict';

const express = require('express');

/** Router for /signup. Auth runs before the controller. */
function createSignupRouter(authMiddleware, controller) {
  const router = express.Router();
  router.post('/complete', authMiddleware, controller.completeSignup);
  return router;
}

module.exports = { createSignupRouter };
