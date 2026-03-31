# 🧩 BlogVerse — Nền tảng Blog Microservices

Nền tảng blog hiện đại được xây dựng với **kiến trúc microservices**. Người dùng có thể đăng ký, viết blog, bình luận và tương tác với nội dung.

> **Công nghệ sử dụng**: Node.js + Express + MongoDB + React (Vite)

---

## 👥 Thành viên nhóm

| Họ tên | MSSV       | Vai trò | Đóng góp |
|--------|------------|---------|----------|
| ...    | 199212572  | ...     | ...      |

---

## 📁 Cấu trúc dự án

```
blog-platform/
├── README.md                       # File này — tổng quan dự án
├── .env.example                    # File mẫu biến môi trường
├── docker-compose.yml              # Orchestration (8 container)
│
├── docs/                           # 📖 Tài liệu
│   ├── analysis-and-design.md      # Phân tích & thiết kế hệ thống
│   ├── architecture.md             # Kiến trúc tổng quan
│   └── api-specs/                  # OpenAPI 3.0 specs
│       ├── service-a.yaml          # User Service API
│       ├── service-b.yaml          # Post Service API
│       └── service-c.yaml          # Comment Service API
│
├── frontend/                       # 🖥️ React SPA (Vite + Nginx)
│   ├── Dockerfile
│   ├── nginx.conf
│   └── src/                        # React components & pages
│
├── gateway/                        # 🚪 API Gateway (Express + HTTP Proxy)
│   ├── Dockerfile
│   └── src/
│
└── services/                       # ⚙️ Backend microservices
    ├── service-a/                  # 👤 User Service (đăng ký, đăng nhập, JWT)
    │   ├── Dockerfile
    │   └── src/
    ├── service-b/                  # 📝 Post Service (CRUD bài viết, danh mục)
    │   ├── Dockerfile
    │   └── src/
    └── service-c/                  # 💬 Comment Service (bình luận, like)
        ├── Dockerfile
        └── src/
```

---

## 🚀 Hướng dẫn chạy dự án

### Yêu cầu cài đặt

- [Docker Desktop](https://docs.docker.com/get-docker/) (đã bao gồm Docker Compose)
- [Git](https://git-scm.com/)

> ⚠️ **Lưu ý**: Chỉ cần cài Docker Desktop, KHÔNG cần cài Node.js, MongoDB hay bất kỳ phần mềm nào khác.

### Chạy nhanh (3 bước)

```bash
# 1. Clone repo và vào thư mục dự án
git clone git@github.com:Diepdt/Blog_web.git
cd Blog_web

# 2. Tạo file .env từ file mẫu
cp .env.example .env
# Trên Windows (PowerShell):
# Copy-Item .env.example .env

# 3. Build và chạy TOÀN BỘ hệ thống (1 lệnh duy nhất!)
docker compose up --build

# 4. Mở trình duyệt
# 🖥️ Frontend:  http://localhost:3000
# 🚪 Gateway:   http://localhost:8080
```

### Dừng hệ thống

```bash
# Dừng tất cả services
docker compose down

# Dừng và xóa dữ liệu (reset database)
docker compose down -v
```

### Kiểm tra dịch vụ

```bash
curl http://localhost:5001/health   # User Service    → {"status":"ok"}
curl http://localhost:5002/health   # Post Service    → {"status":"ok"}
curl http://localhost:5003/health   # Comment Service → {"status":"ok"}
curl http://localhost:8080/health   # API Gateway     → {"status":"ok"}
```

---

## 🏗️ Kiến trúc hệ thống

```
                    ┌─────────────────────────────┐
                    │      Frontend (:3000)        │
                    │      React + Vite + Nginx    │
                    └──────────┬──────────────────┘
                               │
                    ┌──────────▼──────────────────┐
                    │    API Gateway (:8080)       │
                    │    Express + HTTP Proxy      │
                    └──┬───────┬────────┬─────────┘
                       │       │        │
            ┌──────────▼┐ ┌───▼──────┐ ┌▼──────────────┐
            │ User Svc  │ │ Post Svc │ │ Comment Svc   │
            │ (:5001)   │ │ (:5002)  │ │ (:5003)       │
            └─────┬─────┘ └────┬─────┘ └──────┬────────┘
                  │            │               │
            ┌─────▼─────┐ ┌───▼──────┐ ┌──────▼────────┐
            │ MongoDB   │ │ MongoDB  │ │ MongoDB       │
            │ user-db   │ │ post-db  │ │ comment-db    │
            └───────────┘ └──────────┘ └───────────────┘
```

### Mô tả dịch vụ

| Dịch vụ | Port | Database | Chức năng |
|---------|------|----------|-----------|
| **User Service** (service-a) | 5001 | user-db (MongoDB) | Đăng ký, đăng nhập, JWT, quản lý hồ sơ |
| **Post Service** (service-b) | 5002 | post-db (MongoDB) | CRUD bài viết, danh mục, tìm kiếm, phân trang |
| **Comment Service** (service-c) | 5003 | comment-db (MongoDB) | Bình luận, like/unlike, thống kê |
| **API Gateway** | 8080 | — | Proxy routing, CORS, health check |
| **Frontend** | 3000 | — | React SPA, dark theme, responsive |

### Giao tiếp giữa các dịch vụ

- **Frontend → Gateway**: Thông qua Nginx reverse proxy (`/api/*` → Gateway)
- **Gateway → Services**: HTTP Proxy (Docker Compose DNS: `service-a:5000`, `service-b:5000`, `service-c:5000`)
- **Service → Service**: REST API (Post Service gọi User Service để lấy thông tin tác giả)

---

## 📖 Tài liệu

| Tài liệu | Đường dẫn |
|-----------|-----------|
| Phân tích & thiết kế | [docs/analysis-and-design.md](docs/analysis-and-design.md) |
| Kiến trúc hệ thống | [docs/architecture.md](docs/architecture.md) |
| API Spec - User Service | [docs/api-specs/service-a.yaml](docs/api-specs/service-a.yaml) |
| API Spec - Post Service | [docs/api-specs/service-b.yaml](docs/api-specs/service-b.yaml) |
| API Spec - Comment Service | [docs/api-specs/service-c.yaml](docs/api-specs/service-c.yaml) |

---

## ⚠️ Lưu ý quan trọng

1. **Đảm bảo Docker Desktop đang chạy** trước khi thực hiện `docker compose up`
2. **Port không bị chiếm**: Các port `3000`, `5001-5003`, `8080` phải trống
3. **Lần đầu build** sẽ mất 2-5 phút (tải Docker images + npm install)
4. **Lần chạy sau** sẽ nhanh hơn nhiều nhờ Docker cache
5. **Nếu gặp lỗi port**: Chạy `docker compose down` rồi thử lại
