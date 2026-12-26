import { v2 as cloudinary } from 'cloudinary';
import AppError from './AppError.js';

const isConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

/**
 * Applies credentials to the SDK at call time, NOT at module load time.
 * ES module imports are evaluated before dotenv runs in server.js, so a
 * module-level cloudinary.config() would read an empty process.env and the
 * upload would fail with "Must supply api_key".
 */
const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
};

/**
 * Uploads a raw image buffer to Cloudinary and returns its secure URL.
 */
export const uploadImageBuffer = (buffer, folder = 'mini-social/posts') =>
  new Promise((resolve, reject) => {
    if (!isConfigured()) {
      return reject(
        new AppError(
          'Image hosting is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in backend/.env',
          500
        )
      );
    }

    configureCloudinary();

    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', transformation: [{ quality: 'auto', fetch_format: 'auto' }] },
      (error, result) => {
        if (error) {
          // Log only the provider's message/status (never credentials) for debugging.
          console.error(
            `Cloudinary upload failed: ${error.message || 'unknown error'}${
              error.http_code ? ` (HTTP ${error.http_code})` : ''
            }`
          );
          return reject(new AppError('Image upload failed. Please try again.', 500));
        }
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

export default cloudinary;
