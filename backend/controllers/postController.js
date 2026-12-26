import Post from '../models/Post.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  validatePost,
  validateComment,
  isValidObjectId,
} from '../utils/validators.js';

const checkId = (id) => {
  if (!isValidObjectId(id)) throw new AppError(`Invalid post id: ${id}`, 400);
};

/**
 * POST /api/posts  (protected)
 * Body: { text?, image? } – at least one required.
 */
export const createPost = asyncHandler(async (req, res) => {
  const { text = '', image = '' } = req.body || {};
  validatePost({ text, image });

  const post = await Post.create({
    user: req.user._id,
    text: (text || '').trim(),
    image: (image || '').trim(),
  });

  await post.populate('user', 'username profilePicture');

  res.status(201).json({ success: true, post });
});

/**
 * GET /api/posts  (protected)
 * Latest posts first, across all users.
 */
export const getPosts = asyncHandler(async (_req, res) => {
  const posts = await Post.find()
    .sort({ createdAt: -1 })
    .populate('user', 'username profilePicture');

  res.status(200).json({ success: true, count: posts.length, posts });
});

/**
 * GET /api/posts/:id  (protected)
 */
export const getPost = asyncHandler(async (req, res) => {
  checkId(req.params.id);

  const post = await Post.findById(req.params.id).populate('user', 'username profilePicture');
  if (!post) throw new AppError('Post not found', 404);

  res.status(200).json({ success: true, post });
});

/**
 * DELETE /api/posts/:id  (protected – author only)
 */
export const deletePost = asyncHandler(async (req, res) => {
  checkId(req.params.id);

  const post = await Post.findById(req.params.id);
  if (!post) throw new AppError('Post not found', 404);

  const authorId = post.user._id ? post.user._id.toString() : post.user.toString();
  if (authorId !== req.user._id.toString()) {
    throw new AppError('You can only delete your own posts', 403);
  }

  await post.deleteOne();

  res.status(200).json({ success: true, message: 'Post deleted', postId: req.params.id });
});

/**
 * POST /api/posts/:id/like  (protected)
 * Toggles the like: liking twice in a row removes it (no duplicates possible).
 */
export const toggleLike = asyncHandler(async (req, res) => {
  checkId(req.params.id);

  const post = await Post.findById(req.params.id);
  if (!post) throw new AppError('Post not found', 404);

  const userId = req.user._id.toString();
  const index = post.likes.findIndex((id) => id.toString() === userId);

  let liked;
  if (index === -1) {
    post.likes.push(req.user._id); // duplicates impossible: user not present yet
    liked = true;
  } else {
    post.likes.splice(index, 1);
    liked = false;
  }

  await post.save();

  res.status(200).json({
    success: true,
    liked,
    likeCount: post.likes.length,
    likes: post.likes.map((id) => id.toString()),
  });
});

/**
 * POST /api/posts/:id/comments  (protected)
 * Body: { text }
 */
export const addComment = asyncHandler(async (req, res) => {
  checkId(req.params.id);

  const { text } = req.body || {};
  validateComment({ text });

  const post = await Post.findById(req.params.id);
  if (!post) throw new AppError('Post not found', 404);

  post.comments.push({
    user: req.user._id,
    username: req.user.username,
    text: text.trim(),
  });

  await post.save();

  const newComment = post.comments[post.comments.length - 1];

  res.status(201).json({
    success: true,
    comment: newComment,
    commentCount: post.comments.length,
  });
});
