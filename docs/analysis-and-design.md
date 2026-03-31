# 📊 Blog Platform — Analysis and Design

This document outlines the business logic analysis and service-oriented design for the Blog Platform microservices system.

**References:**
1. *Service-Oriented Architecture: Analysis and Design for Services and Microservices* — Thomas Erl (2nd Edition)
2. *Microservices Patterns: With Examples in Java* — Chris Richardson
3. *Bài tập — Phát triển phần mềm hướng dịch vụ* — Hung DN (2024)

---

## 1. 🎯 Problem Statement

- **Domain**: Blogging / Content Management
- **Problem**: Cần một nền tảng blog cho phép người dùng chia sẻ bài viết, tương tác qua bình luận và like, với kiến trúc microservices để dễ mở rộng và bảo trì
- **Users/Actors**:
  - **User (người dùng)**: Đăng ký, đăng nhập, viết bài, bình luận, like
  - **Reader (người đọc)**: Xem bài viết, tìm kiếm, lọc theo danh mục
- **Scope**:
  - ✅ In scope: User auth, CRUD posts, comments, likes, categories, search
  - ❌ Out of scope: Admin panel, media upload, real-time notifications, email

---

## 2. 🧩 Service-Oriented Analysis

### 2.1 Business Process Decomposition

| Step | Activity                  | Actor  | Description                                |
|------|--------------------------|--------|--------------------------------------------|
| 1    | Register/Login           | User   | Tạo tài khoản hoặc đăng nhập để nhận JWT  |
| 2    | Browse posts             | Reader | Xem danh sách bài viết, lọc theo category |
| 3    | Search posts             | Reader | Tìm kiếm bài viết theo từ khóa            |
| 4    | Read post                | Reader | Xem chi tiết bài viết                     |
| 5    | Create post              | User   | Viết bài viết mới (cần đăng nhập)         |
| 6    | Edit/Delete post         | User   | Sửa/xóa bài viết của mình                 |
| 7    | Comment on post          | User   | Bình luận vào bài viết                     |
| 8    | Like/Unlike post         | User   | Thêm/bỏ like bài viết                     |
| 9    | View profile             | User   | Xem thông tin cá nhân và bài viết đã đăng |
| 10   | Edit profile             | User   | Cập nhật displayName, bio                  |

### 2.2 Entity Identification

| Entity   | Attributes                                          | Owned By        |
|----------|-----------------------------------------------------|-----------------|
| User     | id, username, email, password, displayName, bio     | User Service    |
| Post     | id, title, content, summary, authorId, category, tags | Post Service  |
| Comment  | id, postId, userId, content, createdAt              | Comment Service |
| Like     | id, postId, userId, createdAt                       | Comment Service |

### 2.3 Service Candidate Identification

Các service được phân chia dựa trên:

1. **Business capability**: Mỗi service đảm nhận một khả năng nghiệp vụ riêng biệt
   - User Service → Quản lý danh tính & xác thực
   - Post Service → Quản lý nội dung blog
   - Comment Service → Quản lý tương tác người dùng

2. **Domain-Driven Design**: Bounded contexts rõ ràng
   - User Context: user identity, authentication
   - Content Context: posts, categories
   - Interaction Context: comments, likes

3. **Data ownership**: Mỗi service sở hữu database riêng (Database per Service pattern)

---

## 3. 🔄 Service-Oriented Design

### 3.1 Service Inventory

| Service          | Responsibility                  | Type   | Port |
|------------------|---------------------------------|--------|------|
| User Service     | User management & authentication| Entity | 5001 |
| Post Service     | Blog post CRUD & categories     | Entity | 5002 |
| Comment Service  | Comments & likes                | Entity | 5003 |
| API Gateway      | Request routing & CORS          | Utility| 8080 |
| Frontend         | User interface (SPA)            | UI     | 3000 |

### 3.2 Service Capabilities (Interface Design)

**User Service (Service A):**

| Capability       | Method | Endpoint         | Input              | Output           |
|------------------|--------|------------------|--------------------|--------------------|
| Register         | POST   | `/auth/register` | username, email, password | token, user  |
| Login            | POST   | `/auth/login`    | email, password    | token, user        |
| Get profile      | GET    | `/users/me`      | JWT token          | User               |
| Get user         | GET    | `/users/:id`     | user ID            | User (public)      |
| Update profile   | PUT    | `/users/me`      | displayName, bio   | User               |

**Post Service (Service B):**

| Capability       | Method | Endpoint              | Input              | Output            |
|------------------|--------|-----------------------|--------------------|-------------------|
| List posts       | GET    | `/posts`              | page, limit, category, search | Post[] + pagination |
| Get post         | GET    | `/posts/:id`          | post ID            | Post + author     |
| Create post      | POST   | `/posts`              | title, content, ... | Post              |
| Update post      | PUT    | `/posts/:id`          | post fields        | Post              |
| Delete post      | DELETE | `/posts/:id`          | post ID            | success message   |
| List categories  | GET    | `/categories`         | —                  | Category[]        |

**Comment Service (Service C):**

| Capability       | Method | Endpoint                      | Input    | Output           |
|------------------|--------|-------------------------------|----------|------------------|
| List comments    | GET    | `/posts/:postId/comments`     | postId   | Comment[]        |
| Add comment      | POST   | `/posts/:postId/comments`     | content  | Comment          |
| Delete comment   | DELETE | `/comments/:id`               | id       | success message  |
| Toggle like      | POST   | `/posts/:postId/like`         | —        | liked, likeCount |
| Get stats        | GET    | `/posts/:postId/stats`        | postId   | commentCount, likeCount |
| Batch stats      | POST   | `/stats/batch`                | postIds[]| stats{}          |

### 3.3 Service Interactions

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant GW as API Gateway
    participant US as User Service
    participant PS as Post Service
    participant CS as Comment Service
    participant UDB as User DB
    participant PDB as Post DB
    participant CDB as Comment DB

    Note over U,CDB: Flow 1: User Registration
    U->>FE: Fill registration form
    FE->>GW: POST /api/auth/register
    GW->>US: POST /auth/register
    US->>UDB: Save user
    US-->>GW: JWT token + user
    GW-->>FE: Response
    FE-->>U: Redirect to home

    Note over U,CDB: Flow 2: Create & View Post
    U->>FE: Write blog post
    FE->>GW: POST /api/posts (JWT)
    GW->>PS: Create post
    PS->>PDB: Save post
    PS-->>GW: Post created
    GW-->>FE: Response

    U->>FE: View post
    FE->>GW: GET /api/posts/:id
    GW->>PS: Get post
    PS->>PDB: Query post
    PS->>US: GET /users/:authorId (inter-service)
    US-->>PS: Author info
    PS-->>GW: Post + author
    GW-->>FE: Response

    Note over U,CDB: Flow 3: Comment & Like
    U->>FE: Add comment
    FE->>GW: POST /api/posts/:id/comments
    GW->>CS: Add comment
    CS->>CDB: Save comment
    CS->>US: GET /users/:userId (inter-service)
    US-->>CS: User info
    CS-->>GW: Comment + user
    GW-->>FE: Response
```

### 3.4 Data Ownership & Boundaries

| Data Entity | Owner Service   | Access Pattern                            |
|-------------|-----------------|-------------------------------------------|
| User        | User Service    | CRUD via REST API                         |
| Post        | Post Service    | CRUD via REST API                         |
| Comment     | Comment Service | CRUD via REST API                         |
| Like        | Comment Service | Toggle via REST API                       |
| Author info | User Service    | Read via inter-service API call from Post/Comment |

---

## 4. 📋 API Specifications

Complete API definitions are in:
- [`docs/api-specs/service-a.yaml`](api-specs/service-a.yaml) — User Service
- [`docs/api-specs/service-b.yaml`](api-specs/service-b.yaml) — Post Service
- [`docs/api-specs/service-c.yaml`](api-specs/service-c.yaml) — Comment Service

---

## 5. 🗄️ Data Model

### User Service — Data Model

```
┌─────────────────────┐
│       User          │
├─────────────────────┤
│ _id: ObjectId       │
│ username: string    │  unique
│ email: string       │  unique
│ password: string    │  hashed (bcrypt)
│ displayName: string │
│ bio: string         │
│ avatar: string      │
│ createdAt: date     │
│ updatedAt: date     │
└─────────────────────┘
```

### Post Service — Data Model

```
┌─────────────────────┐
│       Post          │
├─────────────────────┤
│ _id: ObjectId       │
│ title: string       │
│ content: string     │
│ summary: string     │
│ authorId: string    │  → User._id
│ category: enum      │
│ tags: string[]      │
│ coverImage: string  │
│ published: boolean  │
│ createdAt: date     │
│ updatedAt: date     │
└─────────────────────┘
```

### Comment Service — Data Model

```
┌─────────────────────┐      ┌─────────────────────┐
│      Comment        │      │        Like         │
├─────────────────────┤      ├─────────────────────┤
│ _id: ObjectId       │      │ _id: ObjectId       │
│ postId: string      │      │ postId: string      │
│ userId: string      │      │ userId: string      │
│ content: string     │      │ createdAt: date     │
│ createdAt: date     │      └─────────────────────┘
│ updatedAt: date     │      unique: (postId, userId)
└─────────────────────┘
```

---

## 6. ❗ Non-Functional Requirements

| Requirement    | Description                                          |
|----------------|------------------------------------------------------|
| Performance    | < 500ms response time for API calls                  |
| Scalability    | Each service can scale independently via Docker       |
| Availability   | Health check endpoints for monitoring                |
| Security       | JWT authentication, password hashing (bcrypt)        |
| Maintainability| Database per service, independent deployment         |