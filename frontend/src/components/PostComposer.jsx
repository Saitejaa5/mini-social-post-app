import { useRef, useState } from 'react';

import { useAuth } from '../context/AuthContext.jsx';
import { postService } from '../services/postService.js';
import Avatar from './Avatar.jsx';
import Spinner from './Spinner.jsx';

const MAX_TEXT = 2000;

/**
 * "What's on your mind?" card – creates text-only, image-only or mixed posts.
 * The image is uploaded to Cloudinary on selection, then referenced by URL.
 */
export default function PostComposer({ onCreated }) {
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [text, setText] = useState('');
  const [image, setImage] = useState(''); // remote URL after upload
  const [imageFile, setImageFile] = useState(null); // local preview source
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setText('');
    setImage('');
    setImageFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
      setError('Only JPEG, PNG, WebP or GIF images are allowed.');
      e.target.value = '';
      return;
    }

    const localUrl = URL.createObjectURL(file);
    setImageFile(file);
    setPreviewUrl(localUrl);

    // Upload immediately so the post flow stays a single step.
    setUploading(true);
    try {
      const data = await postService.uploadImage(file);
      setImage(data.url);
    } catch (err) {
      setError(err.message);
      URL.revokeObjectURL(localUrl);
      setPreviewUrl('');
      setImageFile(null);
      e.target.value = '';
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImage('');
    setImageFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const canSubmit = (text.trim().length > 0 || Boolean(image)) && !uploading && !posting;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setPosting(true);
    try {
      const post = await postService.createPost({ text: text.trim(), image });
      reset();
      onCreated(post.post);
    } catch (err) {
      setError(err.message);
    } finally {
      setPosting(false);
    }
  };

  return (
    <form className="card composer" onSubmit={handleSubmit}>
      <div className="composer__row">
        <Avatar user={user} size={44} />
        <textarea
          className="composer__input"
          placeholder={`What's on your mind, ${user?.username}?`}
          value={text}
          maxLength={MAX_TEXT}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          aria-label="Post text"
        />
      </div>

      {(previewUrl || uploading) && (
        <div className="composer__preview">
          {previewUrl ? (
            <img src={previewUrl} alt="Selected preview" />
          ) : (
            <div className="composer__preview-uploading">
              <Spinner size={22} label="Uploading image…" />
            </div>
          )}
          {!uploading && (
            <button
              type="button"
              className="composer__remove"
              onClick={removeImage}
              aria-label="Remove image"
            >
              ✕
            </button>
          )}
        </div>
      )}

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="composer__actions">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          hidden
          onChange={handleFileChange}
        />
        <button
          type="button"
          className="btn btn--soft"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || posting}
        >
          {uploading ? 'Uploading…' : image ? 'Change photo' : '📷 Photo'}
        </button>

        <span className="composer__hint">
          {text.length > 0 ? `${text.length}/${MAX_TEXT}` : 'Text or photo – at least one'}
        </span>

        <button type="submit" className="btn btn--primary" disabled={!canSubmit}>
          {posting ? <Spinner size={16} /> : 'Post'}
        </button>
      </div>
    </form>
  );
}
