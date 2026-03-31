const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title must be at most 200 characters']
  },
  content: {
    type: String,
    required: [true, 'Content is required']
  },
  summary: {
    type: String,
    maxlength: [500, 'Summary must be at most 500 characters'],
    default: ''
  },
  authorId: {
    type: String,
    required: [true, 'Author ID is required'],
    index: true
  },
  category: {
    type: String,
    enum: ['technology', 'lifestyle', 'travel', 'food', 'health', 'education', 'entertainment', 'other'],
    default: 'other'
  },
  tags: [{
    type: String,
    trim: true
  }],
  coverImage: {
    type: String,
    default: ''
  },
  published: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Text index for search
postSchema.index({ title: 'text', content: 'text', tags: 'text' });

module.exports = mongoose.model('Post', postSchema);
