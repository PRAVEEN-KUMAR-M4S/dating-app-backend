'use strict';

const express = require('express');
const { uploadSingleImage } = require('../middleware/upload');

/** Router for /api/cloudinary. Auth runs before the controller. */
function createCloudinaryRouter(authMiddleware, controller) {
  const router = express.Router();
  router.post('/upload', authMiddleware, uploadSingleImage, controller.uploadImage);
  router.delete('/image', authMiddleware, controller.deleteImage);
  return router;
}

module.exports = { createCloudinaryRouter };
