const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const Post = require('./models/Post');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://post-db:27017/postdb';
const JWT_SECRET = process.env.JWT_SECRET || 'blog-platform-secret-key';
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:5000';

// Middleware
app.use(cors());
app.use(express.json());

// Auth middleware
const authenticate = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Access denied. No token provided.' });
    }
    const token = authHeader.split(' ')[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
};

const optionalAuth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      req.user = jwt.verify(token, JWT_SECRET);
    }
  } catch (error) { /* continue without user */ }
  next();
};

// Helper: fetch user info from user-service
const fetchUserInfo = async (userId) => {
  try {
    const fetch = require('node-fetch');
    const response = await fetch(`${USER_SERVICE_URL}/users/${userId}`);
    if (response.ok) {
      return await response.json();
    }
    return null;
  } catch (error) {
    console.error(`Failed to fetch user ${userId}:`, error.message);
    return null;
  }
};

// ─── Health Check ────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'post-service' });
});

// ─── Category Routes ─────────────────────────────

// GET /categories
app.get('/categories', (req, res) => {
  const categories = [
    { id: 'technology', name: 'Technology', icon: '💻' },
    { id: 'lifestyle', name: 'Lifestyle', icon: '🌿' },
    { id: 'travel', name: 'Travel', icon: '✈️' },
    { id: 'food', name: 'Food', icon: '🍕' },
    { id: 'health', name: 'Health', icon: '🏥' },
    { id: 'education', name: 'Education', icon: '📚' },
    { id: 'entertainment', name: 'Entertainment', icon: '🎬' },
    { id: 'other', name: 'Other', icon: '📝' }
  ];
  res.json(categories);
});

// ─── Post Routes ─────────────────────────────────

// GET /posts — List posts with pagination & filtering
app.get('/posts', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { published: true };
    if (req.query.category) filter.category = req.query.category;
    if (req.query.authorId) filter.authorId = req.query.authorId;
    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Post.countDocuments(filter)
    ]);

    // Enrich posts with author info
    const enrichedPosts = await Promise.all(
      posts.map(async (post) => {
        const author = await fetchUserInfo(post.authorId);
        return {
          ...post,
          id: post._id,
          author: author ? {
            id: author.id,
            username: author.username,
            displayName: author.displayName,
            avatar: author.avatar
          } : { id: post.authorId, username: 'Unknown', displayName: 'Unknown User', avatar: '' }
        };
      })
    );

    res.json({
      posts: enrichedPosts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('List posts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /posts/user/:userId — Get posts by user
app.get('/posts/user/:userId', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { authorId: req.params.userId, published: true };

    const [posts, total] = await Promise.all([
      Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Post.countDocuments(filter)
    ]);

    const author = await fetchUserInfo(req.params.userId);

    const enrichedPosts = posts.map(post => ({
      ...post,
      id: post._id,
      author: author ? {
        id: author.id,
        username: author.username,
        displayName: author.displayName,
        avatar: author.avatar
      } : { id: req.params.userId, username: 'Unknown', displayName: 'Unknown User', avatar: '' }
    }));

    res.json({
      posts: enrichedPosts,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    console.error('Get user posts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /posts/:id — Get single post
app.get('/posts/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).lean();
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const author = await fetchUserInfo(post.authorId);

    res.json({
      ...post,
      id: post._id,
      author: author ? {
        id: author.id,
        username: author.username,
        displayName: author.displayName,
        avatar: author.avatar,
        bio: author.bio
      } : { id: post.authorId, username: 'Unknown', displayName: 'Unknown User', avatar: '' }
    });
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /posts — Create a new post
app.post('/posts', authenticate, async (req, res) => {
  try {
    const { title, content, summary, category, tags, coverImage } = req.body;

    const post = new Post({
      title,
      content,
      summary: summary || content.substring(0, 200),
      authorId: req.user.id,
      category,
      tags: tags || [],
      coverImage
    });

    await post.save();

    res.status(201).json({
      message: 'Post created successfully',
      post: { ...post.toObject(), id: post._id }
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /posts/:id — Update a post (only author)
app.put('/posts/:id', authenticate, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.authorId !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own posts' });
    }

    const allowedUpdates = ['title', 'content', 'summary', 'category', 'tags', 'coverImage', 'published'];
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        post[key] = req.body[key];
      }
    }

    await post.save();
    res.json({
      message: 'Post updated successfully',
      post: { ...post.toObject(), id: post._id }
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    console.error('Update post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /posts/:id — Delete a post (only author)
app.delete('/posts/:id', authenticate, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.authorId !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own posts' });
    }

    await Post.findByIdAndDelete(req.params.id);
    res.json({ message: 'Post deleted successfully' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// (route moved up — see above GET /posts/user/:userId)

// ─── Connect to MongoDB and Start Server ─────────
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB (post-db)');
    app.listen(PORT, () => {
      console.log(`Post Service running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

module.exports = app;
