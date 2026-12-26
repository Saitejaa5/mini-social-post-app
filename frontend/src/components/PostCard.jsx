import { useState } from 'react';

import { useAuth } from '../context/AuthContext.jsx';
import { postService } from '../services/postService.js';
import useTimeAgo, { formatFullDate } from '../hooks/useTimeAgo.js';
import Avatar from './Avatar.jsx';
import Spinner from './Spinner.jsx';
import CommentSection from './CommentSection.jsx';

/**
 * Single feed entry: author, text, image, like / comment actions, comments.
 */
export default function PostCard({ post, onLike, onCommentAdded, onDelete }) {
  const { user } = useAuth();
  const timeAgo = useTimeAgo();

  const [showComments, setShowComments] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isAuthor = post.user?._id === user?._id;
  const liked = post.likes.some((id) => id === user?._id);

  const handleLike = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onLike(post);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (busy) return;
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    setBusy(true);
    setError('');
    try {
      await onDelete(post);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <article className="card post">
      <header className="post__header">
        <Avatar user={post.user} size={44} />
        <div className="post__author">
          <span className="post__username">{post.user?.username || 'Unknown user'}</span>
          <time
            className="post__time"
            dateTime={post.createdAt}
            title={formatFullDate(post.createdAt)}
          >
            {timeAgo(post.createdAt)}
          </time>
        </div>
        {isAuthor && (
          <button
            type="button"
            className="post__delete"
            onClick={handleDelete}
            disabled={busy}
            aria-label="Delete post"
            title="Delete post"
          >
            {busy ? <Spinner size={14} /> : '🗑'}
          </button>
        )}
      </header>

      {post.text && <p className="post__text">{post.text}</p>}

      {post.image && (
        <div className="post__media">
          <img src={post.image} alt="Post attachment" loading="lazy" />
        </div>
      )}

      <div className="post__stats">
        <span>{post.likes.length} like{post.likes.length === 1 ? '' : 's'}</span>
        <button
          type="button"
          className="post__stats-link"
          onClick={() => setShowComments((v) => !v)}
        >
          {post.comments.length} comment{post.comments.length === 1 ? '' : 's'}
        </button>
      </div>

      <div className="post__actions">
        <button
          type="button"
          className={`post__action ${liked ? 'post__action--liked' : ''}`}
          onClick={handleLike}
          disabled={busy}
          aria-pressed={liked}
        >
          <span aria-hidden="true">{liked ? '❤️' : '🤍'}</span>
          {liked ? 'Liked' : 'Like'}
        </button>
        <button
          type="button"
          className={`post__action ${showComments ? 'post__action--active' : ''}`}
          onClick={() => setShowComments((v) => !v)}
          aria-expanded={showComments}
        >
          <span aria-hidden="true">💬</span> Comment
        </button>
      </div>

      {error && (
        <p className="form-error form-error--inline" role="alert">
          {error}
        </p>
      )}

      {showComments && (
        <CommentSection
          post={post}
          onCommentAdded={(comment) => onCommentAdded(post, comment)}
          disabled={busy}
        />
      )}
    </article>
  );
}
