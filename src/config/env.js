'use strict';

require('dotenv').config({ quiet: true });

/** Read server settings from the environment. */
function getConfig() {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) {
    throw new Error('FIREBASE_PROJECT_ID is not set. Add it to server/.env.');
  }

  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';

  return { port, host, projectId };
}

/** Read Cloudinary settings from the environment. */
function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are not set. Add them to server/.env.',
    );
  }

  return { cloudName, apiKey, apiSecret };
}

module.exports = { getConfig, getCloudinaryConfig };