# 🏗️ System Architecture — Blog Platform

## 1. Overview

**BlogVerse** is a modern blogging platform built with microservices architecture. It allows users to register, write blog posts, comment, and like posts, with each business capability handled by an independent service.

- **Problem**: Provide a scalable, maintainable blogging platform
- **Target users**: Content creators and readers
- **Key quality attributes**: Scalability (independent services), Maintainability (database per service), Reliability (health checks)

## 2. Architecture Style

- [x] Microservices
- [x] API Gateway pattern
- [x] Database per service
- [ ] Event-driven / Message queue
- [ ] CQRS / Event Sourcing
- [ ] Saga pattern

## 3. System Components

| Component            | Responsibility                           | Tech Stack            | Port  |
|----------------------|------------------------------------------|-----------------------|-------|
| **Frontend**         | User interface (SPA)                     | React 18 + Vite       | 3000  |
| **API Gateway**      | Request routing, CORS, auth forwarding   | Node.js + Express     | 8080  |
| **User Service**     | User management & authentication         | Node.js + Express     | 5001  |
| **Post Service**     | Blog post CRUD & categories              | Node.js + Express     | 5002  |
| **Comment Service**  | Comments & likes                         | Node.js + Express     | 5003  |
| **User DB**          | User data storage                        | MongoDB 7             | —     |
| **Post DB**          | Post data storage                        | MongoDB 7             | —     |
| **Comment DB**       | Comment/Like data storage                | MongoDB 7             | —     |

## 4. Communication Patterns

- **Synchronous**: REST API between all services
- **Service Discovery**: Docker Compose DNS (service names)
- **Auth**: JWT tokens forwarded through Gateway to services

### Inter-service Communication Matrix

| From → To           | User Service | Post Service | Comment Service | Gateway |
|----------------------|:----------:|:----------:|:----------:|:----------:|
| **Frontend**         |            |            |            | REST (via Nginx) |
| **Gateway**          | REST proxy | REST proxy | REST proxy |            |
| **Post Service**     | REST (get author) |     |            |            |
| **Comment Service**  | REST (get user)   |     |            |            |

## 5. Data Flow

### Typical Request Flow

```
User → Frontend(:3000)
         ↓ (Nginx proxy)
       API Gateway(:8080)
         ├── /api/auth/*    → User Service(:5001) → User DB (MongoDB)
         ├── /api/users/*   → User Service(:5001) → User DB (MongoDB)
         ├── /api/posts/*   → Post Service(:5002) → Post DB (MongoDB)
         │                     ↳ calls User Service for author info
         ├── /api/comments/*→ Comment Service(:5003) → Comment DB (MongoDB)
         │                     ↳ calls User Service for user info
         └── /api/categories → Post Service(:5002)
```

## 6. Architecture Diagram

```mermaid
graph TB
    U[👤 User] --> FE[🖥️ Frontend<br/>React + Vite<br/>:3000]
    FE -->|/api/*| GW[🚪 API Gateway<br/>Express + Proxy<br/>:8080]

    GW -->|/api/auth, /api/users| SA[👤 User Service<br/>Express<br/>:5001]
    GW -->|/api/posts, /api/categories| SB[📝 Post Service<br/>Express<br/>:5002]
    GW -->|/api/comments, /api/likes, /api/stats| SC[💬 Comment Service<br/>Express<br/>:5003]

    SA --> DB1[(🗄️ User DB<br/>MongoDB)]
    SB --> DB2[(🗄️ Post DB<br/>MongoDB)]
    SC --> DB3[(🗄️ Comment DB<br/>MongoDB)]

    SB -.->|GET /users/:id| SA
    SC -.->|GET /users/:id| SA

    style FE fill:#6c5ce7,color:#fff
    style GW fill:#00b894,color:#fff
    style SA fill:#0984e3,color:#fff
    style SB fill:#e17055,color:#fff
    style SC fill:#fdcb6e,color:#000
```

## 7. Deployment

- All services containerized with Docker
- Orchestrated via Docker Compose
- Single command: `docker compose up --build`
- Each service has health check: `GET /health → {"status": "ok"}`

### Docker Services

| Docker Service | Build Context    | Internal Port | External Port |
|----------------|------------------|:------------:|:------------:|
| frontend       | `./frontend`     | 80           | 3000         |
| gateway        | `./gateway`      | 8000         | 8080         |
| service-a      | `./services/service-a` | 5000   | 5001         |
| service-b      | `./services/service-b` | 5000   | 5002         |
| service-c      | `./services/service-c` | 5000   | 5003         |
| user-db        | mongo:7          | 27017        | —            |
| post-db        | mongo:7          | 27017        | —            |
| comment-db     | mongo:7          | 27017        | —            |

## 8. Scalability & Fault Tolerance

- **Independent scaling**: Each service runs in its own container, can be replicated via `docker compose up --scale service-a=3`
- **Database isolation**: Database per service pattern prevents cascading failures
- **Health checks**: Docker health checks auto-restart unhealthy containers
- **Graceful degradation**: If User Service is down, posts/comments still show with "Unknown" author
- **Stateless services**: JWT-based auth allows horizontal scaling without session storage