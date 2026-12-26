import { useCallback, useEffect, useState } from 'react';

import { postService } from '../services/postService.js';
import { useAuth } from '../context/AuthContext.jsx';
import PostComposer from '../components/PostComposer.jsx';
import PostCard from '../components/PostCard.jsx';
import Spinner from '../components/Spinner.jsx';

export default function Feed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await postService.getPosts();
      setPosts(data.posts);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleCreated = (post) => setPosts((prev) => [post, ...prev]);

  const handleLike = async (post) => {
    // Optimistic update – revert and surface the error if the API fails.
    const previous = posts;
    const uid = user._id;
    const wasLiked = post.likes.includes(uid);

    setPosts((prev) =>
      prev.map((p) => {
        if (p._id !== post._id) return p;
        return {
          ...p,
          likes: wasLiked
            ? p.likes.filter((id) => id !== uid)
            : [...p.likes, uid],
        };
      })
    );

    try {
      const data = await postService.toggleLike(post._id);
      setPosts((prev) =>
        prev.map((p) => (p._id === post._id ? { ...p, likes: data.likes } : p))
      );
    } catch (err) {
      setPosts(previous);
      throw err;
    }
  };

  const handleCommentAdded = (post, comment) => {
    setPosts((prev) =>
      prev.map((p) =>
        p._id === post._id ? { ...p, comments: [...p.comments, comment] } : p
      )
    );
  };

  const handleDelete = async (post) => {
    await postService.deletePost(post._id);
    setPosts((prev) => prev.filter((p) => p._id !== post._id));
  };

  return (
    <div className="feed">
      <PostComposer onCreated={handleCreated} />

      {loading && (
        <div className="feed__state">
          <Spinner size={30} label="Loading posts…" />
        </div>
      )}

      {!loading && error && (
        <div className="card feed__state feed__state--error">
          <p>⚠️ {error}</p>
          <button type="button" className="btn btn--primary" onClick={loadPosts}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && posts.length === 0 && (
        <div className="card feed__state">
          <span className="feed__state-icon" aria-hidden="true">
            🌥️
          </span>
          <p className="feed__state-title">No posts yet</p>
          <p className="feed__state-text">Be the first to share something with the community.</p>
        </div>
      )}

      {!loading && !error && posts.length > 0 && (
        <div className="feed__list">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onLike={handleLike}
              onCommentAdded={handleCommentAdded}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
