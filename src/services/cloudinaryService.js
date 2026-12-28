'use strict';

const { getCloudinary } = require('../config/cloudinary');
const { failedPrecondition, invalidArgument } = require('../utils/errors');

const PROFILE_FOLDER = 'kindred/profiles';
const MAX_IMAGE_DIMENSION = 1280;
const JPEG_QUALITY = 80;

/** True when the file bytes start with a JPEG, PNG, or WebP header. */
function isImageFile(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }
  if (buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return true;
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return true;
  }
  return false;
}

/**
 * Cloudinary rules.
 *
 * - Each user uploads only to their own folder: kindred/profiles/<uid>.
 * - A user can delete only images inside their own folder.
 */
function createCloudinaryService({ client, config, profileRepository } = {}) {
  const resolved = client && config ? { cloudinary: client, config } : getCloudinary();
  const sdk = resolved.cloudinary;

  function folderFor(uid) {
    return `${PROFILE_FOLDER}/${uid}`;
  }

  function ownImageId(uid, publicId) {
    const id = typeof publicId === 'string' ? publicId.trim() : '';
    if (id === '') return '';
    const folder = folderFor(uid);
    if (!id.startsWith(`${folder}/`) || id.includes('..')) return '';
    return id;
  }

  function uploadBuffer(folder, buffer) {
    return new Promise((resolve, reject) => {
      const stream = sdk.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          // Limit the stored image so a large upload cannot use many credits.
          transformation: [
            {
              width: MAX_IMAGE_DIMENSION,
              height: MAX_IMAGE_DIMENSION,
              crop: 'limit',
              quality: JPEG_QUALITY,
            },
          ],
        },
        (error, result) => {
          if (error) {
            reject(error);
            return;
          }
          if (
            !result ||
            typeof result.secure_url !== 'string' ||
            typeof result.public_id !== 'string'
          ) {
            reject(new Error('Cloudinary did not return the image fields.'));
            return;
          }
          resolve(result);
        },
      );
      stream.end(buffer);
    });
  }

  /** Upload one image from the server, save it, then delete the old photo. */
  async function uploadProfilePhoto(uid, file) {
    if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
      throw invalidArgument('"file" is required and must be an image.');
    }
    if (!isImageFile(file.buffer)) {
      throw invalidArgument('Image must be JPEG, PNG, or WebP.');
    }

    const profile = await profileRepository.get(uid);
    if (!profile) {
      throw failedPrecondition('Complete signup before uploading a photo.');
    }

    const folder = folderFor(uid);
    const uploaded = await uploadBuffer(folder, file.buffer);
    const secureUrl = uploaded.secure_url;
    const publicId = uploaded.public_id;

    try {
      await profileRepository.updatePhoto(uid, { secureUrl, publicId });
    } catch (error) {
      // Do not keep the new image when the profile save fails.
      try {
        await sdk.uploader.destroy(publicId);
      } catch (_) {}
      throw error;
    }

    const oldPublicId = ownImageId(uid, profile.photoPublicId);
    if (oldPublicId !== '' && oldPublicId !== publicId) {
      try {
        await sdk.uploader.destroy(oldPublicId);
      } catch (_) {
        // The new photo is saved. The old image can be cleaned up later.
      }
    }

    return { secureUrl, publicId };
  }

  async function deleteImage(uid, publicId) {
    const id = typeof publicId === 'string' ? publicId.trim() : '';
    if (id === '') {
      throw invalidArgument('"public_id" is required.');
    }

    const ownId = ownImageId(uid, id);
    if (ownId === '') {
      throw invalidArgument('You can delete only your own images.');
    }

    const profile = await profileRepository.get(uid);
    if (profile && profile.photoPublicId === ownId) {
      await profileRepository.updatePhoto(uid, { secureUrl: '', publicId: '' });
    }

    const result = await sdk.uploader.destroy(ownId);
    return { publicId: ownId, result: result.result };
  }

  return { uploadProfilePhoto, deleteImage };
}

module.exports = { createCloudinaryService };
