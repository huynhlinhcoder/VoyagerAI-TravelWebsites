const cloudinary = require('../config/cloudinary');

/**
 * Shared Cloudinary media service.
 *
 * ARCHITECTURE RULE: every Cloudinary upload/delete in the app must go through
 * this module. Controllers never talk to Cloudinary directly — they hand a
 * buffer to uploadBuffer() / a publicId to deleteAsset() and stay agnostic of
 * the provider.
 */

const DEFAULT_FOLDER = 'voyagerai';

/**
 * Upload an in-memory file buffer to Cloudinary.
 *
 * @param {Buffer} buffer   Raw file bytes (from multer memory storage).
 * @param {Object} options
 * @param {string} [options.folder]   Sub-folder under the app root folder.
 * @param {string} [options.resourceType='image']  Cloudinary resource type.
 * @param {Object} [options.transformation]  Optional eager transformation.
 * @returns {Promise<{ url: string, publicId: string, width: number, height: number, bytes: number, format: string }>}
 */
const uploadBuffer = (buffer, options = {}) =>
  new Promise((resolve, reject) => {
    if (!buffer || !buffer.length) {
      return reject(new Error('No file buffer provided'));
    }

    const {
      folder = '',
      resourceType = 'image',
      transformation,
    } = options;

    const uploadOptions = {
      folder: folder ? `${DEFAULT_FOLDER}/${folder}` : DEFAULT_FOLDER,
      resource_type: resourceType,
    };
    if (transformation) {
      uploadOptions.transformation = transformation;
    }

    const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error) return reject(error);
      resolve({
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        bytes: result.bytes,
        format: result.format,
      });
    });

    stream.end(buffer);
  });

/**
 * Delete an asset by its Cloudinary public ID. Safe to call with a falsy id
 * (no-op) so callers can blindly clean up a previous asset.
 *
 * @param {string} publicId
 * @param {Object} [options]
 * @param {string} [options.resourceType='image']
 * @returns {Promise<{ result: string } | null>}
 */
const deleteAsset = async (publicId, options = {}) => {
  if (!publicId) return null;
  const { resourceType = 'image' } = options;
  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
};

module.exports = { uploadBuffer, deleteAsset, DEFAULT_FOLDER };
