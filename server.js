const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { initDatabase, dbGet, dbRun, dbAll } = require('./database');
const { authMiddleware, JWT_SECRET } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json());

// Serve static frontend files from 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

// Avatar colors library (vibrant premium gradients)
const AVATAR_GRADIENTS = [
  'linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)', // Sunset Coral
  'linear-gradient(135deg, #4E65FF 0%, #92EFFD 100%)', // Cool Sky
  'linear-gradient(135deg, #B5179E 0%, #7209B7 100%)', // Royal Violet
  'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', // Neon Green
  'linear-gradient(135deg, #FF0844 0%, #FFB199 100%)', // Rose Blush
  'linear-gradient(135deg, #F12711 0%, #F5AF19 100%)', // Solar Flare
  'linear-gradient(135deg, #00C6FF 0%, #0072FF 100%)', // Ocean Blue
  'linear-gradient(135deg, #a8c0ff 0%, #3f2b96 100%)', // Aurora Dusk
  'linear-gradient(135deg, #f857a6 0%, #ff5858 100%)', // Candy Bubble
  'linear-gradient(135deg, #3CA55C 0%, #B5AC49 100%)'  // Emerald Gold
];

// --- AUTHENTICATION ENDPOINTS ---

// 1. User Registration
app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Please enter all required fields: username, email, and password.' });
  }

  if (username.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  // Simple email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  try {
    // Check if user already exists
    const existingUser = await dbGet('SELECT * FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existingUser) {
      if (existingUser.username === username) {
        return res.status(400).json({ error: 'Username is already taken. Please try another one.' });
      }
      return res.status(400).json({ error: 'Email is already registered. Please login or use a different email.' });
    }

    // Hash password & select random beautiful avatar gradient
    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = AVATAR_GRADIENTS[Math.floor(Math.random() * AVATAR_GRADIENTS.length)];

    const result = await dbRun(
      'INSERT INTO users (username, email, password_hash, avatar_color) VALUES (?, ?, ?, ?)',
      [username, email, passwordHash, avatarColor]
    );

    // Create token
    const token = jwt.sign(
      { id: result.lastID, username, email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Account successfully created!',
      token,
      user: {
        id: result.lastID,
        username,
        email,
        avatar_color: avatarColor
      }
    });
  } catch (err) {
    console.error('Registration Error:', err);
    res.status(500).json({ error: 'Internal server error during registration. Please try again.' });
  }
});

// 2. User Login
app.post('/api/auth/login', async (req, res) => {
  const { loginIdentifier, password } = req.body; // Can be username or email

  if (!loginIdentifier || !password) {
    return res.status(400).json({ error: 'Please provide both username/email and password.' });
  }

  try {
    // Check user by username OR email
    const user = await dbGet('SELECT * FROM users WHERE username = ? OR email = ?', [loginIdentifier, loginIdentifier]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials. User not found.' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials. Password does not match.' });
    }

    // Create JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Logged in successfully!',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar_color: user.avatar_color
      }
    });
  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// 3. Get Current Authenticated User (Persistent session)
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await dbGet('SELECT id, username, email, avatar_color, created_at FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'User no longer exists.' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Auth check error:', err);
    res.status(500).json({ error: 'Internal server error checking session.' });
  }
});


// --- BLOG POSTS ENDPOINTS ---

// 1. Get All Posts (with Search, Category Filtering, and Author Info)
app.get('/api/posts', async (req, res) => {
  const { category, search } = req.query;
  let query = `
    SELECT posts.*, users.username as author_name, users.avatar_color as author_avatar
    FROM posts
    INNER JOIN users ON posts.author_id = users.id
  `;
  const params = [];
  const whereClauses = [];

  if (category) {
    whereClauses.push('posts.category = ?');
    params.push(category);
  }

  if (search) {
    whereClauses.push('(posts.title LIKE ? OR posts.summary LIKE ? OR posts.content LIKE ?)');
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (whereClauses.length > 0) {
    query += ' WHERE ' + whereClauses.join(' AND ');
  }

  // Sort by date DESC
  query += ' ORDER BY posts.created_at DESC';

  try {
    const posts = await dbAll(query, params);
    res.json({ posts });
  } catch (err) {
    console.error('Get Posts Error:', err);
    res.status(500).json({ error: 'Failed to retrieve blog posts.' });
  }
});

// 2. Get Single Post
app.get('/api/posts/:id', async (req, res) => {
  const { id } = req.params;
  const query = `
    SELECT posts.*, users.username as author_name, users.avatar_color as author_avatar
    FROM posts
    INNER JOIN users ON posts.author_id = users.id
    WHERE posts.id = ?
  `;

  try {
    const post = await dbGet(query, [id]);
    if (!post) {
      return res.status(404).json({ error: 'Blog post not found.' });
    }
    res.json({ post });
  } catch (err) {
    console.error('Get Single Post Error:', err);
    res.status(500).json({ error: 'Error retrieving the blog post.' });
  }
});

// 3. Create Blog Post
app.post('/api/posts', authMiddleware, async (req, res) => {
  const { title, content, summary, category, cover_image } = req.body;

  if (!title || !content || !category) {
    return res.status(400).json({ error: 'Please provide a title, content, and category.' });
  }

  const generatedSummary = summary || (content.length > 150 ? content.substring(0, 147) + '...' : content);
  // Elegant fallback images based on Category if none supplied
  const defaultImages = {
    'Design': 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1000&auto=format&fit=crop&q=80',
    'Technology': 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=1000&auto=format&fit=crop&q=80',
    'Community': 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=1000&auto=format&fit=crop&q=80',
    'General': 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1000&auto=format&fit=crop&q=80'
  };
  const coverUrl = cover_image || defaultImages[category] || defaultImages['General'];

  try {
    const result = await dbRun(
      'INSERT INTO posts (title, content, summary, category, cover_image, author_id) VALUES (?, ?, ?, ?, ?, ?)',
      [title, content, generatedSummary, category, coverUrl, req.user.id]
    );

    const newPost = await dbGet(
      `SELECT posts.*, users.username as author_name, users.avatar_color as author_avatar
       FROM posts
       INNER JOIN users ON posts.author_id = users.id
       WHERE posts.id = ?`,
      [result.lastID]
    );

    res.status(201).json({
      message: 'Article published successfully!',
      post: newPost
    });
  } catch (err) {
    console.error('Create Post Error:', err);
    res.status(500).json({ error: 'Failed to create blog post. Please try again.' });
  }
});

// 4. Update Blog Post
app.put('/api/posts/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { title, content, summary, category, cover_image } = req.body;

  if (!title || !content || !category) {
    return res.status(400).json({ error: 'Please provide a title, content, and category.' });
  }

  try {
    // Check if post exists and user is the author
    const post = await dbGet('SELECT * FROM posts WHERE id = ?', [id]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.author_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden. You can only edit your own posts.' });
    }

    const generatedSummary = summary || (content.length > 150 ? content.substring(0, 147) + '...' : content);

    await dbRun(
      `UPDATE posts 
       SET title = ?, content = ?, summary = ?, category = ?, cover_image = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [title, content, generatedSummary, category, cover_image || post.cover_image, id]
    );

    const updatedPost = await dbGet(
      `SELECT posts.*, users.username as author_name, users.avatar_color as author_avatar
       FROM posts
       INNER JOIN users ON posts.author_id = users.id
       WHERE posts.id = ?`,
      [id]
    );

    res.json({
      message: 'Post updated successfully!',
      post: updatedPost
    });
  } catch (err) {
    console.error('Update Post Error:', err);
    res.status(500).json({ error: 'Failed to update post.' });
  }
});

// 5. Delete Blog Post
app.delete('/api/posts/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const post = await dbGet('SELECT * FROM posts WHERE id = ?', [id]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }

    if (post.author_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden. You can only delete your own posts.' });
    }

    await dbRun('DELETE FROM posts WHERE id = ?', [id]);
    res.json({ message: 'Post and its associated comments deleted successfully.' });
  } catch (err) {
    console.error('Delete Post Error:', err);
    res.status(500).json({ error: 'Failed to delete blog post.' });
  }
});


// --- COMMENTS ENDPOINTS ---

// 1. Get Comments for a Specific Post
app.get('/api/posts/:id/comments', async (req, res) => {
  const { id } = req.params;

  try {
    const comments = await dbAll(
      `SELECT comments.*, users.username as author_name, users.avatar_color as author_avatar
       FROM comments
       INNER JOIN users ON comments.author_id = users.id
       WHERE comments.post_id = ?
       ORDER BY comments.created_at ASC`,
      [id]
    );
    res.json({ comments });
  } catch (err) {
    console.error('Get Comments Error:', err);
    res.status(500).json({ error: 'Failed to retrieve comments.' });
  }
});

// 2. Add Comment to a Post
app.post('/api/posts/:id/comments', authMiddleware, async (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  if (!content || content.trim() === '') {
    return res.status(400).json({ error: 'Comment content cannot be empty.' });
  }

  try {
    // Check if post exists
    const post = await dbGet('SELECT id FROM posts WHERE id = ?', [id]);
    if (!post) {
      return res.status(404).json({ error: 'Cannot add comment. Post not found.' });
    }

    const result = await dbRun(
      'INSERT INTO comments (post_id, author_id, content) VALUES (?, ?, ?)',
      [id, req.user.id, content]
    );

    const newComment = await dbGet(
      `SELECT comments.*, users.username as author_name, users.avatar_color as author_avatar
       FROM comments
       INNER JOIN users ON comments.author_id = users.id
       WHERE comments.id = ?`,
      [result.lastID]
    );

    res.status(201).json({
      message: 'Comment posted successfully!',
      comment: newComment
    });
  } catch (err) {
    console.error('Create Comment Error:', err);
    res.status(500).json({ error: 'Failed to post comment. Please try again.' });
  }
});

// 3. Delete Comment
app.delete('/api/comments/:id', authMiddleware, async (req, res) => {
  const { id } = req.params;

  try {
    const comment = await dbGet('SELECT * FROM comments WHERE id = ?', [id]);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found.' });
    }

    // Only comment author OR post author can delete a comment! Relational governance!
    const post = await dbGet('SELECT author_id FROM posts WHERE id = ?', [comment.post_id]);
    const isCommentOwner = comment.author_id === req.user.id;
    const isPostOwner = post && post.author_id === req.user.id;

    if (!isCommentOwner && !isPostOwner) {
      return res.status(403).json({ error: 'Forbidden. You do not have permission to delete this comment.' });
    }

    await dbRun('DELETE FROM comments WHERE id = ?', [id]);
    res.json({ message: 'Comment deleted successfully.' });
  } catch (err) {
    console.error('Delete Comment Error:', err);
    res.status(500).json({ error: 'Failed to delete comment.' });
  }
});


// Serve index.html for all other routes to support client-side SPA routing!
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


// Initialize database and start Express server
(async () => {
  console.log('Connecting to database and executing initialization schema...');
  await initDatabase();

  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`  🚀 PREMIUM BLOG PLATFORM SERVER RUNNING          `);
    console.log(`  🔗 Local Access: http://localhost:${PORT}        `);
    console.log(`  📂 Static Directory: /public                     `);
    console.log(`====================================================`);
  });
})();
