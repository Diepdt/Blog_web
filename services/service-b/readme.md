# Post Service (Service B)

> Microservice quản lý bài viết blog cho Blog Platform.

## Overview

- **Domain**: Blog post management
- **Data owned**: Posts (title, content, category, tags)
- **Operations**: CRUD posts, filter by category, search, pagination

## Tech Stack

| Component  | Choice           |
|------------|------------------|
| Language   | Node.js 20       |
| Framework  | Express 4        |
| Database   | MongoDB 7        |

## API Endpoints

| Method | Endpoint              | Description                 | Auth Required |
|--------|-----------------------|-----------------------------|:------------:|
| GET    | `/health`             | Health check                | ❌ |
| GET    | `/posts`              | List posts (paginated)      | ❌ |
| GET    | `/posts/:id`          | Get single post             | ❌ |
| POST   | `/posts`              | Create new post             | ✅ |
| PUT    | `/posts/:id`          | Update post (author only)   | ✅ |
| DELETE | `/posts/:id`          | Delete post (author only)   | ✅ |
| GET    | `/posts/user/:userId` | Get posts by user           | ❌ |
| GET    | `/categories`         | List all categories         | ❌ |

### Query Parameters for `GET /posts`

| Param      | Type   | Description                |
|------------|--------|----------------------------|
| `page`     | number | Page number (default: 1)   |
| `limit`    | number | Items per page (default: 10)|
| `category` | string | Filter by category         |
| `authorId` | string | Filter by author           |
| `search`   | string | Full-text search           |

> Full API specification: [`docs/api-specs/service-b.yaml`](../../docs/api-specs/service-b.yaml)

## Running

```bash
docker compose up service-b --build
```

## Project Structure

```
service-b/
├── Dockerfile
├── package.json
├── readme.md
└── src/
    ├── index.js              # Express server + routes
    └── models/
        └── Post.js           # Mongoose Post model
```

## Environment Variables

| Variable           | Description                    | Default                          |
|--------------------|--------------------------------|----------------------------------|
| `MONGO_URI`        | MongoDB connection             | `mongodb://post-db:27017/postdb` |
| `JWT_SECRET`       | Secret key for JWT             | `blog-platform-secret-key`       |
| `USER_SERVICE_URL` | User service URL (inter-service)| `http://service-a:5000`         |
| `PORT`             | Server port                    | `5000`                           |

## Inter-service Communication

- **Calls User Service** — `GET /users/:id` to enrich posts with author info (displayName, avatar)

## Categories

`technology`, `lifestyle`, `travel`, `food`, `health`, `education`, `entertainment`, `other`