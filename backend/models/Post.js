import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [1, 'Comment cannot be empty'],
      maxlength: [500, 'Comment must be at most 500 characters'],
    },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Post author is required'],
    },
    text: {
      type: String,
      trim: true,
      maxlength: [2000, 'Post text must be at most 2000 characters'],
      default: '',
    },
    image: {
      type: String,
      default: '',
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    comments: [commentSchema],
  },
  { timestamps: true }
);

// A post must contain at least text or an image (enforced in the controller too).
postSchema.pre('validate', function (next) {
  if (!this.text?.trim() && !this.image?.trim()) {
    this.invalidate('text', 'A post must contain text or an image');
  }
  next();
});

export default mongoose.model('Post', postSchema);
