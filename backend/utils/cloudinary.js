import { v2 as cloudinary } from 'cloudinary';
import AppError from './AppError.js';

const isConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

if (isConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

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

    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image', transformation: [{ quality: 'auto', fetch_format: 'auto' }] },
      (error, result) => {
        if (error) return reject(new AppError('Image upload failed. Please try again.', 500));
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });

export default cloudinary;
