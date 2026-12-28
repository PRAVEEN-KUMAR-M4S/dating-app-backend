'use strict';

const multer = require('multer');
const { invalidArgument } = require('../utils/errors');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter(req, file, cb) {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      cb(invalidArgument('Image must be JPEG, PNG, or WebP.'));
      return;
    }
    cb(null, true);
  },
});

/** Accept one image in the multipart "file" field. */
function uploadSingleImage(req, res, next) {
  upload.single('file')(req, res, next);
}

module.exports = { uploadSingleImage, MAX_IMAGE_BYTES };
