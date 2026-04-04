const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  postId: {
    type: String,
    required: [true, 'Post ID là bắt buộc'],
    index: true
  },
  userId: {
    type: String,
    required: [true, 'User ID là bắt buộc'],
    index: true
  },
  content: {
    type: String,
    required: [true, 'Nội dung bình luận là bắt buộc'],
    trim: true,
    maxlength: [1000, 'Bình luận không được vượt quá 1000 ký tự']
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Comment', commentSchema);
