import multer from 'multer';

import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { uploadImageBuffer } from '../utils/cloudinary.js';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB

// Keep the file in memory, then stream it to Cloudinary (no temp files on disk).
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return cb(new AppError('Only JPEG, PNG, WebP or GIF images are allowed', 400));
    }
    cb(null, true);
  },
});

/**
 * POST /api/upload  (protected)
 * Multipart form field: `image`
 */
export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No image file was provided', 400);

  const url = await uploadImageBuffer(req.file.buffer);

  res.status(201).json({ success: true, url });
});

export const uploadMiddleware = upload.single('image');
