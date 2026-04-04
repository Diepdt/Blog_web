import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { postAPI, commentAPI } from '../api'
import { useAuth } from '../App'

const CATEGORY_NAMES = {
  technology: 'Công nghệ', lifestyle: 'Đời sống', travel: 'Du lịch', food: 'Ẩm thực',
  health: 'Sức khỏe', education: 'Giáo dục', entertainment: 'Giải trí', other: 'Khác'
}

export default function PostDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [stats, setStats] = useState({ likeCount: 0, commentCount: 0 })
  const [liked, setLiked] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [commentLoading, setCommentLoading] = useState(false)
  const [commentPage, setCommentPage] = useState(1)
  const [commentPagination, setCommentPagination] = useState({ page: 1, totalPages: 1, total: 0 })

  useEffect(() => {
    loadPost()
    setCommentPage(1)
    loadComments(1)
    loadStats()
    if (user) checkLike()
  }, [id, user])

  useEffect(() => {
    loadComments(commentPage)
  }, [commentPage])

  const loadPost = async () => {
    try {
      const data = await postAPI.get(id)
      setPost(data)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const loadComments = async (page = 1) => {
    try {
      const data = await commentAPI.list(id, { page, limit: 10 })
      setComments(data.comments || [])
      setCommentPagination(data.pagination || { page: 1, totalPages: 1, total: 0 })
    } catch (err) {
      console.error('Không thể tải bình luận:', err)
    }
  }

  const loadStats = async () => {
    try {
      const data = await commentAPI.getStats(id)
      setStats(data)
    } catch (err) {
      console.error('Không thể tải thống kê:', err)
    }
  }

  const checkLike = async () => {
    try {
      const data = await commentAPI.checkLike(id)
      setLiked(data.liked)
    } catch { /* chưa đăng nhập */ }
  }

  const handleLike = async () => {
    if (!user) return navigate('/login')
    try {
      const data = await commentAPI.toggleLike(id)
      setLiked(data.liked)
      setStats(prev => ({ ...prev, likeCount: data.likeCount }))
    } catch (err) {
      console.error('Lỗi like:', err)
    }
  }

  const handleComment = async (e) => {
    e.preventDefault()
    if (!user) return navigate('/login')
    if (!newComment.trim()) return

    setCommentLoading(true)
    try {
      const data = await commentAPI.create(id, newComment)
      setCommentPage(1)
      await loadComments(1)
      setNewComment('')
      await loadStats()
    } catch (err) {
      setError(err.message)
    }
    setCommentLoading(false)
  }

  const handleDeleteComment = async (commentId) => {
    if (!confirm('Bạn có chắc muốn xóa bình luận này?')) return
    try {
      await commentAPI.delete(commentId)
      await loadComments(commentPage)
      await loadStats()
    } catch (err) {
      console.error('Lỗi xóa bình luận:', err)
    }
  }

  const handleDeletePost = async () => {
    if (!confirm('Bạn có chắc muốn xóa bài viết này?')) return
    try {
      await postAPI.delete(id)
      navigate('/')
    } catch (err) {
      setError(err.message)
    }
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  }

  const getInitials = (name) => (name || 'U').charAt(0).toUpperCase()

  if (loading) return <div className="page"><div className="loading"><div className="spinner"></div></div></div>
  if (error && !post) return <div className="page"><div className="container"><div className="error-message">{error}</div></div></div>
  if (!post) return <div className="page"><div className="container"><div className="empty-state"><p>Không tìm thấy bài viết</p></div></div></div>

  const isAuthor = user && (user.id === post.authorId || user.id === post.author?.id)

  return (
    <div className="page">
      <div className="container">
        <div className="post-detail">
          {/* Header */}
          <div className="post-detail-header">
            <span className="post-card-category" style={{ marginBottom: 16 }}>
              {CATEGORY_NAMES[post.category] || post.category}
            </span>
            <h1 className="post-detail-title">{post.title}</h1>
            <div className="post-detail-meta">
              <div className="post-card-author">
                {post.author?.avatar ? (
                  <img src={post.author.avatar} alt={post.author?.displayName || 'Tác giả'} className="avatar avatar-image" />
                ) : (
                  <div className="avatar">{getInitials(post.author?.displayName)}</div>
                )}
                <div>
                  <div style={{ fontWeight: 600 }}>{post.author?.displayName || 'Ẩn danh'}</div>
                  {post.author?.username && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>@{post.author.username}</div>
                  )}
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {formatDate(post.createdAt)}
                  </div>
                </div>
              </div>
              {isAuthor && (
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                  <Link to={`/edit/${id}`} className="btn btn-secondary btn-sm">✏️ Sửa</Link>
                  <button onClick={handleDeletePost} className="btn btn-danger btn-sm">🗑️ Xóa</button>
                </div>
              )}
            </div>
          </div>

          {/* Cover Image */}
          {post.coverImage && (
            <img
              src={post.coverImage}
              alt={post.title}
              style={{ width: '100%', borderRadius: 'var(--radius-lg)', marginBottom: 32, maxHeight: 400, objectFit: 'cover' }}
            />
          )}

          {/* Content */}
          <div className="post-detail-content">
            {post.content}
          </div>

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 24 }}>
              {post.tags.map((tag, i) => (
                <span key={i} className="tag"># {tag}</span>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="post-actions">
            <button className={`like-btn ${liked ? 'liked' : ''}`} onClick={handleLike}>
              {liked ? '❤️' : '🤍'} {stats.likeCount} Thích
            </button>
            <span className="stat">💬 {stats.commentCount} Bình luận</span>
          </div>

          {/* Comments */}
          <div className="comments-section">
            <h3>💬 Bình luận ({commentPagination.total || stats.commentCount})</h3>

            {/* Comment Form */}
            {user ? (
              <form className="comment-form" onSubmit={handleComment}>
                <textarea
                  placeholder="Viết bình luận..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={3}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={commentLoading || !newComment.trim()}
                >
                  {commentLoading ? 'Đang gửi...' : 'Gửi bình luận'}
                </button>
              </form>
            ) : (
              <div className="card" style={{ textAlign: 'center', marginBottom: 24 }}>
                <p><Link to="/login" style={{ color: 'var(--accent)' }}>Đăng nhập</Link> để bình luận</p>
              </div>
            )}

            {/* Comment List */}
            {comments.length === 0 ? (
              <div className="empty-state" style={{ padding: 30 }}>
                <p style={{ fontSize: '0.95rem' }}>Chưa có bình luận nào. Hãy là người đầu tiên!</p>
              </div>
            ) : (
              comments.map(comment => {
                const commentId = comment._id || comment.id
                return (
                  <div key={commentId} className="comment-item">
                    <div className="comment-header">
                      <div className="comment-author">
                        {comment.user?.avatar ? (
                          <img
                            src={comment.user.avatar}
                            alt={comment.user?.displayName || 'Người dùng'}
                            className="avatar avatar-image"
                            style={{ width: 28, height: 28, fontSize: '0.7rem' }}
                          />
                        ) : (
                          <div className="avatar" style={{ width: 28, height: 28, fontSize: '0.7rem' }}>
                            {getInitials(comment.user?.displayName)}
                          </div>
                        )}
                        <div className="comment-user-meta">
                          <span>{comment.user?.displayName || 'Ẩn danh'}</span>
                          {comment.user?.username && <span className="comment-username">@{comment.user.username}</span>}
                        </div>
                        <span className="comment-date">{formatDate(comment.createdAt)}</span>
                      </div>
                      {user && user.id === comment.userId && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteComment(commentId)}
                          style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                    <div className="comment-content">{comment.content}</div>
                  </div>
                )
              })
            )}

            {commentPagination.totalPages > 1 && (
              <div className="pagination" style={{ marginTop: 20 }}>
                <button
                  disabled={commentPage <= 1}
                  onClick={() => setCommentPage(p => p - 1)}
                >
                  ← Trước
                </button>
                {Array.from({ length: commentPagination.totalPages }, (_, i) => (
                  <button
                    key={i + 1}
                    className={commentPage === i + 1 ? 'active' : ''}
                    onClick={() => setCommentPage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  disabled={commentPage >= commentPagination.totalPages}
                  onClick={() => setCommentPage(p => p + 1)}
                >
                  Sau →
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
