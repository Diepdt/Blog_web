import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { postAPI } from '../api'
import { useAuth } from '../App'

const CATEGORIES = [
  { id: 'technology', name: 'Công nghệ' },
  { id: 'lifestyle', name: 'Đời sống' },
  { id: 'travel', name: 'Du lịch' },
  { id: 'food', name: 'Ẩm thực' },
  { id: 'health', name: 'Sức khỏe' },
  { id: 'education', name: 'Giáo dục' },
  { id: 'entertainment', name: 'Giải trí' },
  { id: 'other', name: 'Khác' }
]

export default function EditPost() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [summary, setSummary] = useState('')
  const [category, setCategory] = useState('other')
  const [tags, setTags] = useState([])
  const [tagInput, setTagInput] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadPost()
  }, [id])

  const loadPost = async () => {
    try {
      const post = await postAPI.get(id)
      setTitle(post.title)
      setContent(post.content)
      setSummary(post.summary || '')
      setCategory(post.category || 'other')
      setTags(post.tags || [])
      setCoverImage(post.coverImage || '')
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  if (!user) {
    navigate('/login')
    return null
  }

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      if (!tags.includes(tagInput.trim())) {
        setTags([...tags, tagInput.trim()])
      }
      setTagInput('')
    }
  }

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(t => t !== tagToRemove))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      await postAPI.update(id, { title, content, summary, category, tags, coverImage })
      navigate(`/post/${id}`)
    } catch (err) {
      setError(err.message)
    }
    setSaving(false)
  }

  if (loading) return <div className="page"><div className="loading"><div className="spinner"></div></div></div>

  return (
    <div className="page">
      <div className="container">
        <div className="editor-page">
          <h1>✏️ Chỉnh sửa bài viết</h1>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Tiêu đề</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>

            <div className="form-group">
              <label>Tóm tắt</label>
              <input type="text" value={summary} onChange={(e) => setSummary(e.target.value)} />
            </div>

            <div className="form-group">
              <label>Ảnh bìa URL</label>
              <input type="text" value={coverImage} onChange={(e) => setCoverImage(e.target.value)} />
            </div>

            <div className="form-group">
              <label>Danh mục</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Thẻ</label>
              <div className="tag-input-container">
                {tags.map(tag => (
                  <span key={tag} className="tag">
                    {tag}
                    <button type="button" onClick={() => handleRemoveTag(tag)}>×</button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder="Thêm thẻ..."
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={handleAddTag}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Nội dung</label>
              <textarea value={content} onChange={(e) => setContent(e.target.value)} required />
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Đang lưu...' : '💾 Lưu thay đổi'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate(`/post/${id}`)}>
                Hủy
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
