import { api } from './api.js';

export const postService = {
  getPosts: () => api.get('/posts'),

  getPost: (id) => api.get(`/posts/${id}`),

  createPost: ({ text, image }) => api.post('/posts', { text, image }),

  deletePost: (id) => api.del(`/posts/${id}`),

  toggleLike: (id) => api.post(`/posts/${id}/like`),

  addComment: (id, text) => api.post(`/posts/${id}/comments`, { text }),

  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api.postForm('/upload', formData);
  },
};
