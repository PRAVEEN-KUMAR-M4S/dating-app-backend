'use strict';

const { getCloudinary } = require('../config/cloudinary');
const { invalidArgument } = require('../utils/errors');

const PROFILE_FOLDER = 'kindred/profiles';

/**
 * Cloudinary rules.
 *
 * - Each user uploads only to their own folder: kindred/profiles/<uid>.
 * - The server signs the timestamp and folder with the API secret.
 * - A user can delete only images inside their own folder.
 */
function createCloudinaryService({ client, config, now = () => Date.now() } = {}) {
  const resolved = client && config ? { cloudinary: client, config } : getCloudinary();
  const sdk = resolved.cloudinary;
  const settings = resolved.config;

  function folderFor(uid) {
    return `${PROFILE_FOLDER}/${uid}`;
  }

  function createUploadSignature(uid) {
    const folder = folderFor(uid);
    const timestamp = Math.floor(now() / 1000);
    const signature = sdk.utils.api_sign_request(
      { timestamp, folder },
      settings.apiSecret,
    );

    return {
      signature,
      timestamp,
      folder,
      cloudName: settings.cloudName,
      apiKey: settings.apiKey,
    };
  }

  async function deleteImage(uid, publicId) {
    const id = typeof publicId === 'string' ? publicId.trim() : '';
    if (id === '') {
      throw invalidArgument('"public_id" is required.');
    }

    const folder = folderFor(uid);
    if (!id.startsWith(`${folder}/`) || id.includes('..')) {
      throw invalidArgument('You can delete only your own images.');
    }

    const result = await sdk.uploader.destroy(id);
    return { publicId: id, result: result.result };
  }

  return { createUploadSignature, deleteImage };
}

module.exports = { createCloudinaryService };
