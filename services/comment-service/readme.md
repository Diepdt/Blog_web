# Comment Service (Service C)

> Microservice quản lý bình luận và tương tác (like) cho nền tảng Blog.

## Overview

- **Domain**: Bình luận và tương tác (like)
- **Data owned**: Bình luận (Comments), Lượt thích (Likes)
- **Operations**: CRUD bình luận, bật/tắt (toggle) like, lấy số liệu thống kê (stats)

## Tech Stack

| Component  | Choice           |
|------------|------------------|
| Language   | Node.js 20       |
| Framework  | Express 4        |
| Database   | MongoDB 7        |

## API Endpoints

| Method | Endpoint                       | Description                                       | Auth Required |
|--------|--------------------------------|---------------------------------------------------|:-------------:|
| GET    | `/health`                      | Kiểm tra tình trạng dịch vụ (Health check)        | ❌ |
| GET    | `/posts/:postId/comments`      | Lấy danh sách bình luận của một bài viết          | ❌ |
| POST   | `/posts/:postId/comments`      | Thêm một bình luận mới                            | ✅ |
| DELETE | `/comments/:id`                | Xóa bình luận (chỉ dành cho tác giả)              | ✅ |
| POST   | `/posts/:postId/like`          | Bật/tắt thích (Like/Unlike)                       | ✅ |
| GET    | `/posts/:postId/like`          | Kiểm tra xem người dùng đã thích chưa             | ✅ |
| GET    | `/posts/:postId/stats`         | Lấy số liệu thống kê của bài viết                 | ❌ |
| POST   | `/stats/batch`                 | Lấy số liệu thống kê cho nhiều bài viết cùng lúc  | ❌ |

> Full API specification: [`docs/api-specs/comment-service.yaml`](../../docs/api-specs/comment-service.yaml)

## Running Locally

```bash
docker compose up comment-service --build
```

## Project Structure

```
comment-service/
├── Dockerfile
├── package.json
├── readme.md
└── src/
    ├── index.js              # Server Express + định tuyến (routes)
    └── models/
        ├── Comment.js        # Model Comment của Mongoose
        └── Like.js           # Model Like của Mongoose
```

## Environment Variables

| Variable           | Description                            | Default                                |
|--------------------|----------------------------------------|----------------------------------------|
| `MONGO_URI`        | Chuỗi kết nối MongoDB                  | `mongodb://comment-db:27017/commentdb` |
| `JWT_SECRET`       | Mã bí mật để giải mã JWT               | `blog-platform-secret-key`             |
| `USER_SERVICE_URL` | URL của User service (giao tiếp nội bộ)| `http://user-service:5000`                |
| `PORT`             | Cổng server                            | `5000`                                 |

