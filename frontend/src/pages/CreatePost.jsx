import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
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

export default function CreatePost() {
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
  const [loading, setLoading] = useState(false)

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

    if (!title.trim() || !content.trim()) {
      setError('Tiêu đề và nội dung là bắt buộc')
      return
    }

    setLoading(true)
    try {
      const data = await postAPI.create({
        title,
        content,
        summary: summary || content.substring(0, 200),
        category,
        tags,
        coverImage
      })
      const postId = data.post?._id || data.post?.id
      navigate(`/post/${postId}`)
    } catch (err) {
      setError(err.message)
    }
    setLoading(false)
  }

  return (
    <div className="page">
      <div className="container">
        <div className="editor-page">
          <h1>✍️ Tạo bài viết mới</h1>

          {error && <div className="error-message">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Tiêu đề</label>
              <input
                type="text"
                placeholder="Nhập tiêu đề hấp dẫn..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Tóm tắt (không bắt buộc)</label>
              <input
                type="text"
                placeholder="Tóm tắt ngắn gọn về bài viết..."
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Ảnh bìa URL (không bắt buộc)</label>
              <input
                type="text"
                placeholder="https://example.com/image.jpg"
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
              />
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
              <label>Thẻ (nhấn Enter để thêm)</label>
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
              <textarea
                placeholder="Viết nội dung bài viết tại đây..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Đang đăng...' : '🚀 Đăng bài'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
                Hủy
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
