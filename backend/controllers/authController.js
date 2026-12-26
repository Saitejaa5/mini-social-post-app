import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validateSignup, validateLogin } from '../utils/validators.js';

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sendAuthResponse = (user, statusCode, res) => {
  res.status(statusCode).json({
    success: true,
    token: signToken(user._id),
    user: {
      _id: user._id,
      username: user.username,
      email: user.email,
      profilePicture: user.profilePicture,
      createdAt: user.createdAt,
    },
  });
};

/**
 * POST /api/auth/signup
 */
export const signup = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body || {};
  validateSignup({ username, email, password });

  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  const existing = await User.findOne({ $or: [{ email: cleanEmail }, { username: cleanUsername }] });
  if (existing) {
    throw new AppError(
      existing.email === cleanEmail
        ? 'An account with that email already exists'
        : 'That username is already taken',
      409
    );
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    username: cleanUsername,
    email: cleanEmail,
    password: hashedPassword,
  });

  sendAuthResponse(user, 201, res);
});

/**
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  validateLogin({ email, password });

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
  // Generic message so attackers cannot probe which emails exist.
  if (!user) throw new AppError('Incorrect email or password', 401);

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw new AppError('Incorrect email or password', 401);

  sendAuthResponse(user, 200, res);
});

/**
 * GET /api/auth/me  (protected)
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      profilePicture: req.user.profilePicture,
      createdAt: req.user.createdAt,
    },
  });
});
