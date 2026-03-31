# Comment Service (Service C)

> Microservice quản lý bình luận và tương tác (like) cho Blog Platform.

## Overview

- **Domain**: Comments & interactions (likes)
- **Data owned**: Comments, Likes
- **Operations**: CRUD comments, toggle like, get stats

## Tech Stack

| Component  | Choice           |
|------------|------------------|
| Language   | Node.js 20       |
| Framework  | Express 4        |
| Database   | MongoDB 7        |

## API Endpoints

| Method | Endpoint                       | Description              | Auth Required |
|--------|--------------------------------|--------------------------|:------------:|
| GET    | `/health`                      | Health check             | ❌ |
| GET    | `/posts/:postId/comments`      | Get comments for a post  | ❌ |
| POST   | `/posts/:postId/comments`      | Add a comment            | ✅ |
| DELETE | `/comments/:id`                | Delete comment (author)  | ✅ |
| POST   | `/posts/:postId/like`          | Toggle like/unlike       | ✅ |
| GET    | `/posts/:postId/like`          | Check if user liked      | ✅ |
| GET    | `/posts/:postId/stats`         | Get post stats           | ❌ |
| POST   | `/stats/batch`                 | Get stats for many posts | ❌ |

> Full API specification: [`docs/api-specs/service-c.yaml`](../../docs/api-specs/service-c.yaml)

## Running

```bash
docker compose up service-c --build
```

## Project Structure

```
service-c/
├── Dockerfile
├── package.json
├── readme.md
└── src/
    ├── index.js              # Express server + routes
    └── models/
        ├── Comment.js        # Mongoose Comment model
        └── Like.js           # Mongoose Like model
```

## Environment Variables

| Variable           | Description                    | Default                              |
|--------------------|--------------------------------|--------------------------------------|
| `MONGO_URI`        | MongoDB connection             | `mongodb://comment-db:27017/commentdb` |
| `JWT_SECRET`       | Secret key for JWT             | `blog-platform-secret-key`           |
| `USER_SERVICE_URL` | User service URL (inter-service)| `http://service-a:5000`             |
| `PORT`             | Server port                    | `5000`                               |

## Inter-service Communication

- **Calls User Service** — `GET /users/:id` to enrich comments with user info (displayName, avatar)
