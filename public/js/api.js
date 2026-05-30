// ==========================================================================
// AURA CLIENT API SERVICE WRAPPER
// ==========================================================================

const API_BASE = '/api';

const ApiService = {
  // Token Storage Helpers
  getToken() {
    return localStorage.getItem('aura_auth_token');
  },

  setToken(token) {
    localStorage.setItem('aura_auth_token', token);
  },

  clearToken() {
    localStorage.removeItem('aura_auth_token');
  },

  // Base fetch request helper with auth headers pre-configured
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    
    // Set headers
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! Status: ${response.status}`);
      }

      return data;
    } catch (err) {
      console.error(`API Request Error [${endpoint}]:`, err);
      throw err;
    }
  },

  // --- AUTH SERVICES ---
  async login(loginIdentifier, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ loginIdentifier, password })
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  },

  async register(username, email, password) {
    const data = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password })
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  },

  async getMe() {
    const token = this.getToken();
    if (!token) return null;
    try {
      return await this.request('/auth/me');
    } catch (err) {
      // If token is invalid or expired, clear it
      this.clearToken();
      return null;
    }
  },

  // --- POSTS SERVICES ---
  async getPosts({ category, search } = {}) {
    let endpoint = '/posts';
    const params = [];

    if (category && category !== 'All') {
      params.push(`category=${encodeURIComponent(category)}`);
    }
    if (search && search.trim() !== '') {
      params.push(`search=${encodeURIComponent(search)}`);
    }

    if (params.length > 0) {
      endpoint += `?${params.join('&')}`;
    }

    return this.request(endpoint);
  },

  async getPost(id) {
    return this.request(`/posts/${id}`);
  },

  async createPost(postData) {
    return this.request('/posts', {
      method: 'POST',
      body: JSON.stringify(postData)
    });
  },

  async updatePost(id, postData) {
    return this.request(`/posts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(postData)
    });
  },

  async deletePost(id) {
    return this.request(`/posts/${id}`, {
      method: 'DELETE'
    });
  },

  // --- COMMENTS SERVICES ---
  async getComments(postId) {
    return this.request(`/posts/${postId}/comments`);
  },

  async createComment(postId, content) {
    return this.request(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content })
    });
  },

  async deleteComment(commentId) {
    return this.request(`/comments/${commentId}`, {
      method: 'DELETE'
    });
  }
};
