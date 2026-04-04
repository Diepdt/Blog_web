# User Service

> Microservice quản lý người dùng và xác thực cho Blog Platform.

## Overview

- **Domain**: User management & Authentication
- **Data owned**: Users (username, email, password, profile)
- **Operations**: Register, Login, Get/Update profile

## Tech Stack

| Component  | Choice           |
|------------|------------------|
| Language   | Node.js 20       |
| Framework  | Express 4        |
| Database   | MongoDB 7        |
| Auth       | JWT + bcryptjs   |

## API Endpoints

| Method | Endpoint         | Description              | Auth Required |
|--------|------------------|--------------------------|:------------:|
| GET    | `/health`        | Health check             | ❌ |
| POST   | `/auth/register` | Register new user        | ❌ |
| POST   | `/auth/login`    | Login → JWT token        | ❌ |
| GET    | `/users/me`      | Get current user profile | ✅ |
| GET    | `/users/:id`     | Get user profile (public)| ❌ |
| PUT    | `/users/me`      | Update profile           | ✅ |

> Full API specification: [`docs/api-specs/user-service.yaml`](../../docs/api-specs/user-service.yaml)

## Running

```bash
# From project root
docker compose up user-service --build

# Or standalone
cd src/
npm install && npm start
```

## Project Structure

```
user-service/
├── Dockerfile
├── package.json
├── readme.md
└── src/
    ├── index.js              # Express server + routes
    ├── models/
    │   └── User.js           # Mongoose User model
    └── middleware/
        └── auth.js           # JWT authentication middleware
```

## Environment Variables

| Variable     | Description           | Default                          |
|--------------|-----------------------|----------------------------------|
| `MONGO_URI`  | MongoDB connection    | `mongodb://user-db:27017/userdb` |
| `JWT_SECRET` | Secret key for JWT    | `blog-platform-secret-key`       |
| `PORT`       | Server port           | `5000`                           |

## Inter-service Communication

This service is called by:
- **Post Service** — `GET /users/:id` to get author info
- **Comment Service** — `GET /users/:id` to get commenter info

## Testing

```bash
# Health check
curl http://localhost:5001/health

# Register
curl -X POST http://localhost:5001/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@test.com","password":"123456"}'

# Login
curl -X POST http://localhost:5001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"123456"}'
```