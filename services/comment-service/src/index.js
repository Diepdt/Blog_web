const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const Comment = require('./models/Comment');
const Like = require('./models/Like');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://comment-db:27017/commentdb';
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
  res.json({ status: 'ok', service: 'comment-service' });
});

// ─── Comment Routes ──────────────────────────────

// GET /posts/:postId/comments — Get comments for a post
app.get('/posts/:postId/comments', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [comments, total] = await Promise.all([
      Comment.find({ postId: req.params.postId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Comment.countDocuments({ postId: req.params.postId })
    ]);

    // Enrich comments with user info
    const enrichedComments = await Promise.all(
      comments.map(async (comment) => {
        const user = await fetchUserInfo(comment.userId);
        return {
          ...comment,
          id: comment._id,
          user: user ? {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            avatar: user.avatar
          } : { id: comment.userId, username: 'Unknown', displayName: 'Unknown', avatar: '' }
        };
      })
    );

    res.json({
      comments: enrichedComments,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /posts/:postId/comments — Add a comment
app.post('/posts/:postId/comments', authenticate, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const comment = new Comment({
      postId: req.params.postId,
      userId: req.user.id,
      content: content.trim()
    });

    await comment.save();

    const user = await fetchUserInfo(req.user.id);

    res.status(201).json({
      message: 'Comment added successfully',
      comment: {
        ...comment.toObject(),
        id: comment._id,
        user: user ? {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          avatar: user.avatar
        } : { id: req.user.id, username: req.user.username, displayName: req.user.username, avatar: '' }
      }
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join(', ') });
    }
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /comments/:id — Delete a comment (only the author)
app.delete('/comments/:id', authenticate, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    if (comment.userId !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }

    await Comment.findByIdAndDelete(req.params.id);
    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Like Routes ─────────────────────────────────

// POST /posts/:postId/like — Toggle like
app.post('/posts/:postId/like', authenticate, async (req, res) => {
  try {
    const existingLike = await Like.findOne({
      postId: req.params.postId,
      userId: req.user.id
    });

    if (existingLike) {
      // Unlike
      await Like.findByIdAndDelete(existingLike._id);
      const likeCount = await Like.countDocuments({ postId: req.params.postId });
      return res.json({ message: 'Post unliked', liked: false, likeCount });
    } else {
      // Like
      const like = new Like({
        postId: req.params.postId,
        userId: req.user.id
      });
      await like.save();
      const likeCount = await Like.countDocuments({ postId: req.params.postId });
      return res.json({ message: 'Post liked', liked: true, likeCount });
    }
  } catch (error) {
    console.error('Toggle like error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /posts/:postId/like — Check if current user liked the post
app.get('/posts/:postId/like', authenticate, async (req, res) => {
  try {
    const existingLike = await Like.findOne({
      postId: req.params.postId,
      userId: req.user.id
    });
    const likeCount = await Like.countDocuments({ postId: req.params.postId });
    res.json({ liked: !!existingLike, likeCount });
  } catch (error) {
    console.error('Check like error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Stats Routes ────────────────────────────────

// GET /posts/:postId/stats — Get post stats
app.get('/posts/:postId/stats', async (req, res) => {
  try {
    const [commentCount, likeCount] = await Promise.all([
      Comment.countDocuments({ postId: req.params.postId }),
      Like.countDocuments({ postId: req.params.postId })
    ]);

    res.json({ postId: req.params.postId, commentCount, likeCount });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /stats/batch — Get stats for multiple posts
app.post('/stats/batch', async (req, res) => {
  try {
    const { postIds } = req.body;
    if (!postIds || !Array.isArray(postIds)) {
      return res.status(400).json({ error: 'Mang postIds la bat buoc' });
    }

    const stats = {};
    await Promise.all(
      postIds.map(async (postId) => {
        const [commentCount, likeCount] = await Promise.all([
          Comment.countDocuments({ postId }),
          Like.countDocuments({ postId })
        ]);
        stats[postId] = { commentCount, likeCount };
      })
    );

    res.json(stats);
  } catch (error) {
    console.error('Loi thong ke hang loat:', error);
    res.status(500).json({ error: 'Loi may chu noi bo' });
  }
});

// ─── Connect to MongoDB and Start Server ─────────
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('✅ Da ket noi MongoDB (comment-db)');
    app.listen(PORT, () => {
      console.log(`🚀 Comment Service dang chay tai cong ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

module.exports = app;