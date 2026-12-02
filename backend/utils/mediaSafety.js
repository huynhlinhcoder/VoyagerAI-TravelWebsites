/**
 * Validate Cloudinary publicIds before delete / ownership lookups.
 * Rejects path traversal and ids outside the app root folder.
 */
const isSafePublicId = (publicId) => {
  if (typeof publicId !== 'string') return false;
  if (!publicId.startsWith('voyagerai/')) return false;
  if (publicId.includes('..') || publicId.includes('//') || publicId.includes('\\')) {
    return false;
  }
  if (publicId.length > 300) return false;
  return true;
};

module.exports = { isSafePublicId };
