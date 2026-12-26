import { Router } from 'express';

import {
  createPost,
  getPosts,
  getPost,
  deletePost,
  toggleLike,
  addComment,
} from '../controllers/postController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

// Every route requires authentication (protected routes).
router.use(protect);

router.route('/').post(createPost).get(getPosts);
router.route('/:id').get(getPost).delete(deletePost);
router.post('/:id/like', toggleLike);
router.post('/:id/comments', addComment);

export default router;
