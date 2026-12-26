import { Router } from 'express';

import { protect } from '../middleware/auth.js';
import { uploadImage, uploadMiddleware } from '../controllers/uploadController.js';

const router = Router();

router.post('/', protect, uploadMiddleware, uploadImage);

export default router;
