'use strict';

const express = require('express');

/** Router for /api/cloudinary. Auth runs before the controller. */
function createCloudinaryRouter(authMiddleware, controller) {
  const router = express.Router();
  router.get('/signature', authMiddleware, controller.getSignature);
  router.delete('/image', authMiddleware, controller.deleteImage);
  return router;
}

module.exports = { createCloudinaryRouter };
