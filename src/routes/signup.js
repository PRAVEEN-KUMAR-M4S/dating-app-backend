'use strict';

const express = require('express');
const { createSignupController } = require('../controllers/signupController');

/** Router for /signup. Auth runs before the controller. */
function createSignupRouter(authMiddleware, controller = createSignupController()) {
  const router = express.Router();
  router.post('/complete', authMiddleware, controller.completeSignup);
  return router;
}

module.exports = { createSignupRouter };
