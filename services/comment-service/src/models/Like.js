const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
  postId: {
    type: String,
    required: [true, 'Post ID là bắt buộc'],
    index: true
  },
  userId: {
    type: String,
    required: [true, 'User ID là bắt buộc'],
    index: true
  }
}, {
  timestamps: true
});

// Đảm bảo một người dùng chỉ có thể thích một bài viết một lần
likeSchema.index({ postId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Like', likeSchema);
