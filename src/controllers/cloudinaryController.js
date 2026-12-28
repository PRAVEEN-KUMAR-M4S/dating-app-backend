'use strict';

const { invalidArgument } = require('../utils/errors');
const { requireUid } = require('../utils/request');

/** Handles the Cloudinary upload and delete routes. */
function createCloudinaryController({ cloudinaryService }) {
  return {
    async uploadImage(req, res, next) {
      try {
        const uid = requireUid(req);
        if (!req.file) {
          throw invalidArgument('"file" is required.');
        }

        const result = await cloudinaryService.uploadProfilePhoto(
          uid,
          req.file,
        );
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },

    async deleteImage(req, res, next) {
      try {
        const uid = requireUid(req);
        const body =
          req.body && typeof req.body === 'object' && !Array.isArray(req.body)
            ? req.body
            : {};
        const publicId = req.query.public_id ?? body.public_id;
        if (typeof publicId !== 'string' || publicId.trim() === '') {
          throw invalidArgument('"public_id" is required.');
        }

        const result = await cloudinaryService.deleteImage(uid, publicId);
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}

module.exports = { createCloudinaryController };
