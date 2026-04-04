# Post Service

> Microservice quản lý bài viết cho nền tảng Blog Platform.

## Overview

Dịch vụ này chịu trách nhiệm quản lý toàn bộ vòng đời của các bài viết trên blog.
- **Lĩnh vực nghiệp vụ**: Bao gồm việc tạo, truy xuất, cập nhật và xóa (CRUD) các bài viết.
- **Sở hữu dữ liệu**: Quản lý dữ liệu `Posts`, bao gồm tiêu đề, nội dung, tóm tắt, danh mục, thẻ và thông tin tham chiếu đến tác giả.
- **Các hoạt động cung cấp**: Cung cấp các endpoint cho việc CRUD bài viết, liệt kê danh mục, lấy bài viết theo người dùng, cũng như tìm kiếm và lọc bài viết.

## Tech Stack

| Component  | Choice             |
|------------|--------------------|
| Language   | Node.js 20         |
| Framework  | Express 4          |
| Database   | MongoDB 7          |

## API Endpoints

| Method | Endpoint              | Description                                  |
|--------|-----------------------|----------------------------------------------|
| GET    | `/health`             | Health check                                 |
| GET    | `/categories`         | Get the list of available post categories    |
| GET    | `/posts`              | List all published posts (paginated, filterable) |
| POST   | `/posts`              | Create a new post (auth required)            |
| GET    | `/posts/user/:userId` | Get all published posts by a specific user   |
| GET    | `/posts/:id`          | Get a single post by its ID                  |
| PUT    | `/posts/:id`          | Update a post (author only, auth required)   |
| DELETE | `/posts/:id`          | Delete a post (author only, auth required)   |

> Full API specification: [`docs/api-specs/post-service.yaml`](../../docs/api-specs/post-service.yaml)

## Running Locally

```bash
# From project root
docker compose up post-service --build
```

## Project Structure

```
post-service/
├── Dockerfile
├── readme.md
└── src/
    ├── index.js
    └── models/
        └── Post.js
```

## Environment Variables

| Variable           | Description                                  | Default                          |
|--------------------|----------------------------------------------|----------------------------------|
| `PORT`             | The port the server will listen on.          | `5000`                           |
| `MONGO_URI`        | The connection string for the MongoDB database. | `mongodb://post-db:27017/postdb` |
| `JWT_SECRET`       | The secret key used to sign and verify JWTs. | `blog-platform-secret-key`       |
| `USER_SERVICE_URL` | The base URL for the internal User Service (A). | `http://user-service:5000`          |