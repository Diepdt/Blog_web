# API Gateway

> Cổng vào duy nhất (Single Entry Point) cho tất cả các request từ client. Định tuyến các yêu cầu đến các dịch vụ microservice tương ứng.

## Tổng quan

API Gateway hoạt động như một người điều phối trung tâm:
- Nhận các request từ frontend tại cổng `8080`
- Định tuyến chúng đến các dịch vụ backend thích hợp (User, Post, Comment Services)
- Xử lý CORS (Cross-Origin Resource Sharing)
- Chuyển tiếp JWT tokens tới các dịch vụ
- Xử lý các lỗi và trả về phản hồi thích hợp

## các Trách nhiệm Chính

| Trách nhiệm | Mô tả |
|-----------|-------|
| **Định tuyến Request** | Chuyển tiếp request `/api/*` đến dịch vụ phù hợp dựa vào đường dẫn |
| **Xử lý CORS** | Cho phép frontend (cổng 3000) gửi request cross-origin |
| **Chuyển tiếp Header** | Giữ nguyên headers như `Authorization` (JWT token) |
| **Xử lý Lỗi** | Trả về 502 Bad Gateway nếu upstream service không khả dụng |
| **Chuyển tiếp Body** | Phù hợp xử lý POST/PUT request bodies |
| **Kiểm tra Sức khỏe** | Expose `GET /health` endpoint để giám sát |

## Ngôn ngữ Công nghệ

| Thành phần | Lựa chọn |
|-----------|---------|
| Ngôn ngữ | Node.js 20 |
| Framework | Express 4 |
| Proxy | Native Node.js `http` module |

## Bảng Định tuyến

| Đường dẫn Bên ngoài | Dịch vụ Đích | URL Nội bộ | Mô tả |
|------------------|------------|-----------|-------|
| `/api/auth/*` | User Service | `http://user-service:5000/auth/*` | Đăng ký, Đăng nhập |
| `/api/users/*` | User Service | `http://user-service:5000/users/*` | Hồ sơ người dùng |
| `/api/posts` | Post Service | `http://post-service:5000/posts` | CRUD bài viết |
| `/api/categories/*` | Post Service | `http://post-service:5000/categories/*` | Danh mục bài viết |
| `/api/posts/:id/comments/*` | Comment Service | `http://comment-service:5000/posts/:id/comments/*` | Bình luận |
| `/api/posts/:id/like` | Comment Service | `http://comment-service:5000/posts/:id/like` | Thích/Bỏ thích |
| `/api/posts/:id/stats` | Comment Service | `http://comment-service:5000/posts/:id/stats` | Thống kê tương tác |
| `/api/comments/*` | Comment Service | `http://comment-service:5000/comments/*` | Quản lý bình luận |
| `/api/stats/*` | Comment Service | `http://comment-service:5000/stats/*` | Thống kê tổng hợp |

## Chạy Gateway

### Sử dụng Docker (Khuyến nghị)

```bash
# Từ thư mục gốc dự án
docker compose up gateway --build
```

Gateway sẽ khả dụng tại: `http://localhost:8080`

### Chạy Cục bộ

```bash
# Cài đặt phụ thuộc
npm install

# Chạy server
npm start
```

## Cấu hình

Gateway sử dụng Docker Compose networking. Các dịch vụ được truy cập bằng tên dịch vụ của chúng được định nghĩa trong `docker-compose.yml`:

```javascript
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://user-service:5000';
const POST_SERVICE_URL = process.env.POST_SERVICE_URL || 'http://post-service:5000';
const COMMENT_SERVICE_URL = process.env.COMMENT_SERVICE_URL || 'http://comment-service:5000';
```

## Biến Môi trường

| Biến | Mô tả | Mặc định |
|------|-------|---------|
| `PORT` | Cổng Gateway nội bộ | `8000` |
| `USER_SERVICE_URL` | URL User Service | `http://user-service:5000` |
| `POST_SERVICE_URL` | URL Post Service | `http://post-service:5000` |
| `COMMENT_SERVICE_URL` | URL Comment Service | `http://comment-service:5000` |

## Luồng Xử lý Request

### 1. Frontend gửi Request
```
Frontend (localhost:3000)
    ↓ HTTP request
localhost:8080/api/posts
```

### 2. Gateway nhận & Định tuyến
```
Gateway (mã getTargetService)
    ↓ Khớp /api/posts → Post Service
Rewrite as /posts
```

### 3. Post Service xử lý
```
Post Service (user-service:5000)
    ↓ Xử lý logic
    ↓ Truy vấn Database
Response 200 + JSON
```

### 4. Gateway trả về Response
```
Frontend nhận ← localhost:8080
```

## Ví dụ Kiểm tra

```bash
# Kiểm tra sức khỏe Gateway
curl http://localhost:8080/health

# Đăng ký người dùng (định tuyến đến User Service)
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@test.com","password":"123456"}'

# Tạo bài viết (định tuyến đến Post Service, yêu cầu chứng thực)
curl -X POST http://localhost:8080/api/posts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"title":"Bài viết test","content":"...","category":"Tech"}'

# Tìm nạp bài viết (định tuyến đến Post Service)
curl http://localhost:8080/api/posts

# Thích bài viết (định tuyến đến Comment Service)
curl -X POST http://localhost:8080/api/posts/POST_ID/like \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Lưu ý Thực thi

- **Tên Dịch vụ, không localhost**: Sử dụng tên dịch vụ (`user-service`, `post-service`, v.v.) cho URL upstream bên trong Docker, KHÔNG `localhost` vì mỗi container có `localhost` riêng
- **Cổng Lộ thị**: Gateway lộ thị cổng `8080` tới host machine; cổng nội bộ là `8000`
- **Unmatched Routes**: Các route không khớp với bảng định tuyến sẽ trả về 404 với danh sách các route có sẵn
- **CORS**: Gateway accept tất cả origins (`*`) và tất cả methods (GET, POST, PUT, DELETE, OPTIONS)
- **JWT Forwarding**: `Authorization` header được chuyển tiếp tới các dịch vụ; các dịch vụ backend xác thực token độc lập

## Kiểm tra Kết nối

```bash
# Từ máy local, nếu backend chạy trong Docker Compose:
curl http://localhost:8080/health
# Kỳ vọng: {"status":"ok","service":"api-gateway"}

# Từ bên trong container (ví dụ, frontend gọi gateway):
curl http://gateway:8000/health
# (cùng response)
```

## Troubleshooting

| Vấn đề | Nguyên nhân | Giải pháp |
|--------|-----------|---------|
| 502 Bad Gateway | Dịch vụ upstream không khả dụng | Kiểm tra dịch vụ backend có chạy không: `docker compose ps` |
| 404 Not Found | Đường dẫn không khớp | Kiểm tra bảng định tuyến, đảm bảo `/api/*` prefix |
| CORS Error | Origins không được phép | Gateway đã cấu hình `*`; kiểm tra browser console |
| DNS Resolution Failed | Tên dịch vụ sai | Đảm bảo service names trong `docker-compose.yml` khớp với URL (ví dụ: `user-service`)
