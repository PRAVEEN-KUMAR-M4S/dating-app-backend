'use strict';

const { v2: cloudinary } = require('cloudinary');
const { getCloudinaryConfig } = require('./env');

/** Configure the Cloudinary SDK from the environment and return it. */
function getCloudinary() {
  const config = getCloudinaryConfig();
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });
  return { cloudinary, config };
}

module.exports = { getCloudinary };
