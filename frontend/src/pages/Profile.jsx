import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { authAPI, postAPI } from '../api'
import { useAuth } from '../App'

export default function Profile() {
  const { id } = useParams()
  const { user: currentUser, login } = useAuth()
  const navigate = useNavigate()

  const isOwnProfile = !id || (currentUser && id === currentUser.id)

  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOwnProfile && !currentUser) {
      navigate('/login')
      return
    }
    loadProfile()
  }, [id, currentUser])

  const loadProfile = async () => {
    try {
      let profileData
      if (isOwnProfile) {
        profileData = await authAPI.getProfile()
      } else {
        profileData = await authAPI.getUser(id)
      }
      setProfile(profileData)
      setDisplayName(profileData.displayName || '')
      setBio(profileData.bio || '')

      // Load user's posts
      const userId = profileData.id || profileData._id
      const postsData = await postAPI.list({ authorId: userId, limit: 50 })
      setPosts(postsData.posts || [])
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  const handleSaveProfile = async () => {
    setSaving(true)
    try {
      const data = await authAPI.updateProfile({ displayName, bio })
      setProfile(data.user)
      setEditing(false)
      if (data.user) {
        login(localStorage.getItem('token'), data.user)
      }
    } catch (err) {
      setError(err.message)
    }
    setSaving(false)
  }

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      day: 'numeric', month: 'short', year: 'numeric'
    })
  }

  const getInitials = (name) => (name || 'U').charAt(0).toUpperCase()

  if (loading) return <div className="page"><div className="loading"><div className="spinner"></div></div></div>
  if (error && !profile) return <div className="page"><div className="container"><div className="error-message">{error}</div></div></div>
  if (!profile) return null

  return (
    <div className="page">
      <div className="container">
        {/* Profile Header */}
        <div className="profile-header">
          <div className="avatar avatar-lg">
            {getInitials(profile.displayName)}
          </div>
          <div className="profile-info" style={{ flex: 1 }}>
            {editing ? (
              <div>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <input
                    type="text"
                    placeholder="Tên hiển thị"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <textarea
                    placeholder="Giới thiệu bản thân"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={2}
                    style={{ minHeight: 60 }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-primary btn-sm" onClick={handleSaveProfile} disabled={saving}>
                    {saving ? 'Đang lưu...' : 'Lưu'}
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditing(false)}>Hủy</button>
                </div>
              </div>
            ) : (
              <>
                <h1>{profile.displayName}</h1>
                <div className="username">@{profile.username}</div>
                {profile.bio && <div className="bio">{profile.bio}</div>}
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 8 }}>
                  Tham gia từ {formatDate(profile.createdAt)}
                </div>
                {isOwnProfile && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditing(true)}
                    style={{ marginTop: 12 }}
                  >
                    ✏️ Chỉnh sửa hồ sơ
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* User's Posts */}
        <h2 style={{ marginBottom: 20 }}>
          {isOwnProfile ? 'Bài viết của tôi' : `Bài viết của ${profile.displayName}`}
          <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '1rem', marginLeft: 8 }}>
            ({posts.length})
          </span>
        </h2>

        {posts.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📝</div>
            <p>{isOwnProfile ? 'Bạn chưa viết bài nào.' : 'Chưa có bài viết nào.'}</p>
            {isOwnProfile && (
              <Link to="/create" className="btn btn-primary" style={{ marginTop: 16 }}>
                ✍️ Viết bài đầu tiên
              </Link>
            )}
          </div>
        ) : (
          <div className="post-grid">
            {posts.map(post => {
              const postId = post._id || post.id
              return (
                <Link to={`/post/${postId}`} key={postId} className="post-card">
                  {post.coverImage && (
                    <img src={post.coverImage} alt={post.title} className="post-card-cover" />
                  )}
                  <div className="post-card-body">
                    <span className="post-card-category">{post.category}</span>
                    <h3 className="post-card-title">{post.title}</h3>
                    <p className="post-card-summary">{post.summary}</p>
                    <div className="post-card-footer">
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {formatDate(post.createdAt)}
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
