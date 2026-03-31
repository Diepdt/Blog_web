# API Gateway

## Overview

The API Gateway serves as the single entry point for all client requests. It routes incoming requests to the appropriate backend microservice.

## Responsibilities

- **Request routing**: Forward requests to the correct service
- **CORS handling**: Allow frontend cross-origin requests
- **Auth header forwarding**: Pass JWT tokens to backend services
- **Error handling**: Return 502 when services are unavailable
- **Body forwarding**: Properly forward POST/PUT request bodies

## Tech Stack

| Component  | Choice                     |
|------------|----------------------------|
| Language   | Node.js 20                 |
| Framework  | Express 4                  |
| Proxy      | http-proxy-middleware 3    |

## Routing Table

| External Path                    | Target Service  | Internal URL                              |
|----------------------------------|-----------------|-------------------------------------------|
| `/api/auth/*`                    | User Service    | `http://service-a:5000/auth/*`            |
| `/api/users/*`                   | User Service    | `http://service-a:5000/users/*`           |
| `/api/posts/*`                   | Post Service    | `http://service-b:5000/posts/*`           |
| `/api/categories/*`              | Post Service    | `http://service-b:5000/categories/*`      |
| `/api/posts/:postId/comments/*`  | Comment Service | `http://service-c:5000/posts/.../comments/*` |
| `/api/posts/:postId/like`        | Comment Service | `http://service-c:5000/posts/.../like`    |
| `/api/posts/:postId/stats`       | Comment Service | `http://service-c:5000/posts/.../stats`   |
| `/api/comments/*`                | Comment Service | `http://service-c:5000/comments/*`        |
| `/api/stats/*`                   | Comment Service | `http://service-c:5000/stats/*`           |

## Running

```bash
# From project root
docker compose up gateway --build
```

## Configuration

The gateway uses Docker Compose networking. Services are accessible by their
service names defined in `docker-compose.yml`.

## Environment Variables

| Variable              | Description            | Default                  |
|-----------------------|------------------------|--------------------------|
| `PORT`                | Gateway port           | `8000`                   |
| `USER_SERVICE_URL`    | User service URL       | `http://service-a:5000`  |
| `POST_SERVICE_URL`    | Post service URL       | `http://service-b:5000`  |
| `COMMENT_SERVICE_URL` | Comment service URL    | `http://service-c:5000`  |

## Notes

- Use service names (not `localhost`) for upstream URLs inside Docker
- The gateway exposes port 8080 to the host (mapped from internal 8000)
- All `/api/*` routes are proxied; unmatched routes return 404 with available routes
