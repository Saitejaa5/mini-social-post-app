import { useState } from 'react';

import { useAuth } from '../context/AuthContext.jsx';
import { postService } from '../services/postService.js';
import useTimeAgo, { formatFullDate } from '../hooks/useTimeAgo.js';
import Avatar from './Avatar.jsx';
import Spinner from './Spinner.jsx';

/**
 * Inline comment thread for a post: lists stored comments and lets the
 * logged-in user add new ones (updates instantly in the UI).
 */
export default function CommentSection({ post, onCommentAdded, disabled }) {
  const { user } = useAuth();
  const timeAgo = useTimeAgo();
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const data = await postService.addComment(post._id, trimmed);
      onCommentAdded(data.comment);
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="comments">
      {post.comments.length === 0 ? (
        <p className="comments__empty">No comments yet. Be the first to comment.</p>
      ) : (
        <ul className="comments__list">
          {post.comments.map((c) => (
            <li key={c._id} className="comment">
              <Avatar username={c.username} size={32} />
              <div className="comment__body">
                <div className="comment__meta">
                  <span className="comment__author">{c.username}</span>
                  <time dateTime={c.createdAt} title={formatFullDate(c.createdAt)}>
                    {timeAgo(c.createdAt)}
                  </time>
                </div>
                <p className="comment__text">{c.text}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form className="comments__form" onSubmit={handleSubmit}>
        <Avatar user={user} size={32} />
        <input
          type="text"
          className="comments__input"
          placeholder="Write a comment…"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          aria-label="Comment text"
          disabled={disabled}
        />
        <button
          type="submit"
          className="btn btn--primary btn--sm"
          disabled={!text.trim() || submitting || disabled}
        >
          {submitting ? <Spinner size={14} /> : 'Send'}
        </button>
      </form>

      {error && (
        <p className="form-error form-error--inline" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
