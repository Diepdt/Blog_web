const API_BASE = '/api';

const getHeaders = (withAuth = false) => {
  const headers = { 'Content-Type': 'application/json' };
  if (withAuth) {
    const token = localStorage.getItem('token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async (response) => {
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }
  return data;
};

// ─── Auth API ────────────────────────────────────
export const authAPI = {
  register: async (userData) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(userData)
    });
    return handleResponse(res);
  },

  login: async (credentials) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(credentials)
    });
    return handleResponse(res);
  },

  getProfile: async () => {
    const res = await fetch(`${API_BASE}/users/me`, {
      headers: getHeaders(true)
    });
    return handleResponse(res);
  },

  updateProfile: async (data) => {
    const res = await fetch(`${API_BASE}/users/me`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  getUser: async (userId) => {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  }
};

// ─── Post API ────────────────────────────────────
export const postAPI = {
  list: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/posts?${query}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  get: async (postId) => {
    const res = await fetch(`${API_BASE}/posts/${postId}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  create: async (postData) => {
    const res = await fetch(`${API_BASE}/posts`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify(postData)
    });
    return handleResponse(res);
  },

  update: async (postId, postData) => {
    const res = await fetch(`${API_BASE}/posts/${postId}`, {
      method: 'PUT',
      headers: getHeaders(true),
      body: JSON.stringify(postData)
    });
    return handleResponse(res);
  },

  delete: async (postId) => {
    const res = await fetch(`${API_BASE}/posts/${postId}`, {
      method: 'DELETE',
      headers: getHeaders(true)
    });
    return handleResponse(res);
  },

  getByUser: async (userId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/posts/user/${userId}?${query}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getCategories: async () => {
    const res = await fetch(`${API_BASE}/categories`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  }
};

// ─── Comment API ─────────────────────────────────
export const commentAPI = {
  list: async (postId, params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/posts/${postId}/comments?${query}`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  create: async (postId, content) => {
    const res = await fetch(`${API_BASE}/posts/${postId}/comments`, {
      method: 'POST',
      headers: getHeaders(true),
      body: JSON.stringify({ content })
    });
    return handleResponse(res);
  },

  delete: async (commentId) => {
    const res = await fetch(`${API_BASE}/comments/${commentId}`, {
      method: 'DELETE',
      headers: getHeaders(true)
    });
    return handleResponse(res);
  },

  toggleLike: async (postId) => {
    const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
      method: 'POST',
      headers: getHeaders(true)
    });
    return handleResponse(res);
  },

  checkLike: async (postId) => {
    const res = await fetch(`${API_BASE}/posts/${postId}/like`, {
      headers: getHeaders(true)
    });
    return handleResponse(res);
  },

  getStats: async (postId) => {
    const res = await fetch(`${API_BASE}/posts/${postId}/stats`, {
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getBatchStats: async (postIds) => {
    const res = await fetch(`${API_BASE}/stats/batch`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ postIds })
    });
    return handleResponse(res);
  }
};
