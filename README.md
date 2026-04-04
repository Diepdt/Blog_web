# Blog Platform — Microservices

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> Hệ thống Nền tảng Blog (Blog Platform) cho phép người dùng đăng ký, đăng nhập, viết bài blog, bình luận và tương tác với bài viết của người khác.
> 
> Giải pháp được triển khai theo kiến trúc Microservices dựa trên phương pháp Domain-Driven Design (DDD). Hệ thống phân rã thành 3 dịch vụ tự chủ (User Service, Post Service, Comment Service) phối hợp qua API Gateway. Mỗi dịch vụ sở hữu tầng lưu dữ liệu độc lập, giúp đảm bảo sự gắn kết lỏng, tăng cường khả năng mở rộng và dễ dàng bảo trì.

> **New to this repo?** See [`GETTING_STARTED.md`](GETTING_STARTED.md) for setup instructions and workflow guide.

---

## Team Members

| Name | Student ID | Role | Contribution |
|------|------------|------|-------------|
| Nguyễn Văn Đạt | B22DCC199 | Service A — User & Authentication | Thiết kế và xây dựng User Service: đăng ký, đăng nhập, xác thực JWT, quản lý hồ sơ |
| Dương Tuấn Điệp | B22DCCN212 | Service B — Post Management | Thiết kế và xây dựng Post Service: CRUD bài viết, danh mục, tìm kiếm, phân trang |
| Lê Đăng Ninh | B22DCCN572 | Service C — Comment & Interaction | Thiết kế và xây dựng Comment Service: bình luận, like/unlike, thống kê tương tác |

---

## Business Process

Hệ thống Blog Platform tự động hóa quy trình xuất bản và tương tác nội dung blog. Người dùng có thể:
- **Đăng ký / Đăng nhập** — Tạo tài khoản và xác thực bằng JWT
- **Viết bài blog** — Tạo, chỉnh sửa, xuất bản bài viết với danh mục và thẻ
- **Tương tác xã hội** — Bình luận trên bài viết, thích/bỏ thích, xem thống kê
- **Quản lý hồ sơ** — Cập nhật thông tin cá nhân

Hệ thống được chia thành 3 Microservices độc lập, mỗi cái quản lý một Bounded Context:
- **Service A (User Service)** — Quản lý người dùng, đăng ký, đăng nhập, xác thực
- **Service B (Post Service)** — Quản lý bài viết, danh mục, tìm kiếm, phân trang
- **Service C (Comment Service)** — Quản lý bình luận, like/unlike, thống kê tương tác

---

## Architecture

```mermaid
graph LR
    U["User"] --> FE["Frontend :3000"]
    FE --> GW["API Gateway :8080"]
    GW --> SA["Service A :5001"]
    GW --> SB["Service B :5002"]
    GW --> SC["Service C :5003"]
    SA --> DB1["MongoDB - userdb"]
    SB --> DB2["MongoDB - postdb"]
    SC --> DB3["MongoDB - commentdb"]
    SB -.->|GET /users/:id| SA
    SC -.->|GET /users/:id| SA
```

| Component | Responsibility | Tech Stack | Port |
|-----------|----------------|------------|------|
| **Frontend** | Giao diện người dùng | React 18 + Vite + Nginx | 3000 |
| **Gateway** | Định tuyến request đến các service | Express 4 + Node.js 20 | 8080 |
| **Service A** | Quản lý người dùng & xác thực | Express 4 + MongoDB 7 | 5001 |
| **Service B** | Quản lý bài viết blog | Express 4 + MongoDB 7 | 5002 |
| **Service C** | Quản lý bình luận & tương tác | Express 4 + MongoDB 7 | 5003 |

> Full documentation: [`docs/architecture.md`](docs/architecture.md) · [`docs/analysis-and-design-ddd.md`](docs/analysis-and-design-ddd.md)

---

## Getting Started

```bash
# Clone and initialize
git clone <your-repo-url>
cd mid-project-199212572
cp .env.example .env

# Build and run with Docker Compose
docker compose up --build
```

### Verify

```bash
curl http://localhost:8080/health   # Gateway
curl http://localhost:5001/health   # Service A (User)
curl http://localhost:5002/health   # Service B (Post)
curl http://localhost:5003/health   # Service C (Comment)
```

---

## API Documentation

- [User Service — OpenAPI Spec](docs/api-specs/user-service.yaml)
- [Post Service — OpenAPI Spec](docs/api-specs/post-service.yaml)
- [Comment Service — OpenAPI Spec](docs/api-specs/comment-service.yaml)

---

## License

This project uses the [MIT License](LICENSE).

> Template by [Hung Dang](https://github.com/hungdn1701) · [Template guide](GETTING_STARTED.md)
