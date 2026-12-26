import AppError from './AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;
const URL_REGEX = /^https?:\/\/.+/i;

/**
 * Runs a list of { condition, message } checks and throws a 400 with the
 * first failing message. Returns true when everything passes.
 */
export const assertValid = (checks) => {
  const failed = checks.find((c) => !c.condition);
  if (failed) throw new AppError(failed.message, 400);
  return true;
};

export const validateSignup = ({ username, email, password }) => {
  assertValid([
    { condition: typeof username === 'string', message: 'Username is required' },
    {
      condition: username.trim().length >= 3,
      message: 'Username must be at least 3 characters',
    },
    {
      condition: username.trim().length <= 30,
      message: 'Username must be at most 30 characters',
    },
    {
      condition: USERNAME_REGEX.test(username.trim()),
      message: 'Username may only contain letters, numbers and underscores',
    },
    { condition: typeof email === 'string' && EMAIL_REGEX.test(email.trim()), message: 'Please provide a valid email address' },
    { condition: typeof password === 'string', message: 'Password is required' },
    { condition: password.length >= 6, message: 'Password must be at least 6 characters' },
    { condition: password.length <= 72, message: 'Password must be at most 72 characters' },
  ]);
};

export const validateLogin = ({ email, password }) => {
  assertValid([
    { condition: typeof email === 'string' && email.trim().length > 0, message: 'Email is required' },
    { condition: typeof password === 'string' && password.length > 0, message: 'Password is required' },
  ]);
};

export const validatePost = ({ text, image }) => {
  const hasText = typeof text === 'string' && text.trim().length > 0;
  const hasImage = typeof image === 'string' && image.trim().length > 0;

  assertValid([
    { condition: text === undefined || text === null || typeof text === 'string', message: 'Post text must be a string' },
    { condition: image === undefined || image === null || typeof image === 'string', message: 'Post image must be a string' },
    { condition: (text || '').length <= 2000, message: 'Post text must be at most 2000 characters' },
    { condition: hasText || hasImage, message: 'A post must contain text or an image' },
  ]);

  if (hasImage) {
    assertValid([
      { condition: URL_REGEX.test(image.trim()), message: 'Post image must be a valid URL' },
    ]);
  }
};

export const validateComment = ({ text }) => {
  assertValid([
    { condition: typeof text === 'string' && text.trim().length > 0, message: 'Comment text is required' },
    { condition: text.trim().length <= 500, message: 'Comment must be at most 500 characters' },
  ]);
};

export const isValidObjectId = (id) => /^[a-fA-F0-9]{24}$/.test(id);
