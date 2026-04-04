import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { postAPI, commentAPI } from '../api'

const CATEGORY_NAMES = {
  technology: 'Công nghệ', lifestyle: 'Đời sống', travel: 'Du lịch', food: 'Ẩm thực',
  health: 'Sức khỏe', education: 'Giáo dục', entertainment: 'Giải trí', other: 'Khác'
}

const CATEGORY_ICONS = {
  technology: '💻', lifestyle: '🌿', travel: '✈️', food: '🍕',
  health: '🏥', education: '📚', entertainment: '🎬', other: '📝'
}

export default function Home() {
  const [posts, setPosts] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    loadPosts()
  }, [selectedCategory, page])

  const loadCategories = async () => {
    try {
      const data = await postAPI.getCategories()
      setCategories(data)
    } catch (err) {
      console.error('Không thể tải danh mục:', err)
    }
  }

  const loadPosts = async () => {
    setLoading(true)
    try {
      const params = { page, limit: 9 }
      if (selectedCategory) params.category = selectedCategory
      if (search) params.search = search

      const data = await postAPI.list(params)
      setPosts(data.posts || [])
      setPagination(data.pagination || {})

      if (data.posts && data.posts.length > 0) {
        const postIds = data.posts.map(p => p._id || p.id)
        try {
          const batchStats = await commentAPI.getBatchStats(postIds)
          setStats(batchStats)
        } catch { /* Stats không quan trọng */ }
      }
    } catch (err) {
      console.error('Không thể tải bài viết:', err)
    }
    setLoading(false)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    loadPosts()
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      day: 'numeric', month: 'short', year: 'numeric'
    })
  }

  const getInitials = (name) => {
    return (name || 'U').charAt(0).toUpperCase()
  }

  return (
    <div className="page">
      <div className="container">
        {/* Hero */}
        <div className="hero">
          <h1>Chào mừng đến <span>BlogVerse</span></h1>
          <p>Khám phá những câu chuyện, ý tưởng và kiến thức từ cộng đồng người viết của chúng tôi.</p>
          <form onSubmit={handleSearch} style={{ maxWidth: 500, margin: '0 auto', display: 'flex', gap: 8 }}>
            <input
              type="text"
              placeholder="Tìm kiếm bài viết..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary">Tìm kiếm</button>
          </form>
        </div>

        {/* Category Filter */}
        <div className="category-filter">
          <button
            className={`category-btn ${!selectedCategory ? 'active' : ''}`}
            onClick={() => { setSelectedCategory(''); setPage(1); }}
          >
            Tất cả
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              className={`category-btn ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => { setSelectedCategory(cat.id); setPage(1); }}
            >
              {cat.icon} {CATEGORY_NAMES[cat.id] || cat.name}
            </button>
          ))}
        </div>

        {/* Posts Grid */}
        {loading ? (
          <div className="loading"><div className="spinner"></div></div>
        ) : posts.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📝</div>
            <p>Chưa có bài viết nào. Hãy là người đầu tiên viết bài!</p>
          </div>
        ) : (
          <>
            <div className="post-grid">
              {posts.map(post => {
                const postId = post._id || post.id
                const postStats = stats[postId] || { commentCount: 0, likeCount: 0 }
                return (
                  <Link to={`/post/${postId}`} key={postId} className="post-card">
                    {post.coverImage && (
                      <img src={post.coverImage} alt={post.title} className="post-card-cover" />
                    )}
                    <div className="post-card-body">
                      <span className="post-card-category">
                        {CATEGORY_ICONS[post.category] || '📝'} {CATEGORY_NAMES[post.category] || post.category}
                      </span>
                      <h3 className="post-card-title">{post.title}</h3>
                      <p className="post-card-summary">{post.summary}</p>
                      <div className="post-card-footer">
                        <div className="post-card-author">
                          {post.author?.avatar ? (
                            <img src={post.author.avatar} alt={post.author?.displayName || 'Tác giả'} className="avatar avatar-image" />
                          ) : (
                            <div className="avatar">
                              {getInitials(post.author?.displayName)}
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600 }}>{post.author?.displayName || 'Ẩn danh'}</div>
                            {post.author?.username && (
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>@{post.author.username}</div>
                            )}
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {formatDate(post.createdAt)}
                            </div>
                          </div>
                        </div>
                        <div className="post-card-stats">
                          <span className="stat">❤️ {postStats.likeCount}</span>
                          <span className="stat">💬 {postStats.commentCount}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="pagination">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  ← Trước
                </button>
                {Array.from({ length: pagination.totalPages }, (_, i) => (
                  <button
                    key={i + 1}
                    className={page === i + 1 ? 'active' : ''}
                    onClick={() => setPage(i + 1)}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  Sau →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
