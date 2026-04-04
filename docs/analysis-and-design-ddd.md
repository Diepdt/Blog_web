# Phân tích và Thiết kế — Tiếp cận Domain-Driven Design

> **Thay thế cho**: [`analysis-and-design.md`](analysis-and-design.md) (tiếp cận SOA/Erl).
> Chọn **một** tiếp cận, không chọn cả hai. Sử dụng cái này nếu team bạn ưa thích phát hiện ranh giới dịch vụ qua domain events hơn là phân rã quy trình.

**Tài liệu tham khảo:**
1. *Domain-Driven Design: Tackling Complexity in the Heart of Software* — Eric Evans
2. *Microservices Patterns: With Examples in Java* — Chris Richardson
3. *Bài tập — Phát triển phần mềm hướng dịch vụ* — Hung Dang (bằng tiếng Việt)

---

## Phần 1 — Phát hiện Lĩnh vực

### 1.1 Định nghĩa Quy trình Kinh doanh

Mô tả hoặc vẽ sơ đồ quy trình kinh doanh cấp cao cần tự động hóa.

- **Lĩnh vực**: Nền tảng Blog Xã hội — Chia sẻ nội dung do người dùng tạo, bình luận và tương tác xã hội
- **Quy trình Kinh doanh**: Xuất bản và tương tác bài viết blog (Publishing & Post Interaction)
  - Đăng ký & Xác thực → Tạo & Quản lý Bài viết → Tương tác Bình luận & Thích → Xem Thống kê
- **Diễn viên (Actors)**: 
  - Người dùng chưa đăng nhập (duyệt bài viết, xem bình luận, thống kê)
  - Người dùng đã đăng nhập (tạo/chỉnh sửa bài viết, bình luận, thích/bỏ thích)
  - Hệ thống (Gateway API, Các dịch vụ, Cơ sở dữ liệu)
- **Phạm vi (Scope)**: Tập trung vào quy trình **Xuất bản & Tương tác Nội dung** bao gồm:
  - Xác thực người dùng (đăng ký, đăng nhập)
  - Vòng đời bài viết (tạo, xem, cập nhật, xóa, xuất bản)
  - Quản lý bình luận (thêm, xóa)
  - Chức năng thích/bỏ thích
  - Thống kê tương tác theo bài viết

**Sơ đồ Quy trình:**

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant Gateway as API Gateway
    participant UserSvc as User Service
    participant PostSvc as Post Service
    participant CommentSvc as Comment Service

    User->>Gateway: 1. Đăng ký/Đăng nhập
    Gateway->>UserSvc: POST /auth/register | POST /auth/login
    UserSvc-->>Gateway: JWT Token
    Gateway-->>User: Token + Thông tin Người dùng

    User->>Gateway: 2. Tạo Bài viết
    Gateway->>PostSvc: POST /posts (JWT)
    PostSvc->>UserSvc: GET /users/:id (làm giàu tác giả)
    UserSvc-->>PostSvc: Thông tin Tác giả
    PostSvc-->>Gateway: Bài viết Được tạo
    Gateway-->>User: Chi tiết Bài viết

    User->>Gateway: 3. Xem Bài viết & Bình luận
    Gateway->>PostSvc: GET /posts/:id
    PostSvc-->>Gateway: Dữ liệu Bài viết
    Gateway->>CommentSvc: GET /posts/:postId/comments
    CommentSvc->>UserSvc: GET /users/:commenterId
    UserSvc-->>CommentSvc: Thông tin Người bình luận
    CommentSvc-->>Gateway: Bình luận
    Gateway-->>User: Bài viết + Bình luận

    User->>Gateway: 4. Thêm Bình luận / Thích
    Gateway->>CommentSvc: POST /posts/:postId/comments | POST /posts/:postId/like (JWT)
    CommentSvc->>UserSvc: GET /users/:id (làm giàu)
    UserSvc-->>CommentSvc: Thông tin Người dùng
    CommentSvc-->>Gateway: Thành công
    Gateway-->>User: Bình luận/Thích Cập nhật

    User->>Gateway: 5. Xem Thống kê
    Gateway->>CommentSvc: GET /posts/:postId/stats
    CommentSvc-->>Gateway: Số bình luận, Số thích
    Gateway-->>User: Thống kê
```

### 1.2 Các Hệ thống Tự động hóa Hiện có

| Tên Hệ thống | Loại | Vai trò hiện tại | Phương thức Tương tác |
|-------------|------|--------------|-------------------|
| Frontend (React + Vite + Nginx) | Ứng dụng Web | Giao diện người dùng, gọi API | HTTP REST qua `/api/*` |
| API Gateway (Express) | Microservice | Định tuyến request tới dịch vụ tương ứng | HTTP proxy nội bộ Docker DNS |
| User Service (Express + MongoDB) | Microservice | Quản lý user, đăng ký/login, profile, JWT | REST + MongoDB (userdb) |
| Post Service (Express + MongoDB) | Microservice | Quản lý bài viết, danh mục, tìm kiếm, phân trang | REST + MongoDB (postdb) |
| Comment Service (Express + MongoDB) | Microservice | Quản lý bình luận, lượt thích, thống kê tương tác | REST + MongoDB (commentdb) |
| Docker Compose | Điều phối | Quản lý networking giữa các dịch vụ | Phân giải DNS (ví dụ: `http://user-service:5000`) |

> **Hiện trạng**: Hệ thống đã được tự động hóa theo kiến trúc microservices với mô hình database-per-service. Không còn xử lý thủ công.

### 1.3 Yêu cầu Phi Chức năng

| Yêu cầu    | Mô tả |
|----------------|-------------|
| Hiệu suất    | API phản hồi nhanh cho thao tác phổ biến (danh sách bài, danh sách bình luận, thống kê). Hỗ trợ phân trang để tránh tải dữ liệu lớn một lần. Mục tiêu < 500ms latency. |
| Bảo mật       | Xác thực bằng JWT cho các thao tác nhạy cảm (tạo/chỉnh sửa bài, bình luận, thích/bỏ thích). Gateway chuyển tiếp header `Authorization`. Mã hóa mật khẩu bằng bcryptjs. |
| Khả năng mở rộng    | Mỗi dịch vụ tách biệt và có database riêng, có thể co giãn độc lập theo tải (đặc biệt Post/Comment services). Hỗ trợ horizontal scaling thông qua Docker Compose. |
| Tính khả dụng   | Health check (`GET /health`) cho từng dịch vụ; nếu một dịch vụ lỗi thì các dịch vụ khác vẫn độc lập hoạt động. Logic retry cho các cuộc gọi giữa các dịch vụ. |
| Tính nhất quán Dữ liệu | Chấp nhận eventual consistency giữa các dịch vụ (ví dụ: độ trễ cập nhật thống kê). Không có giao dịch phân tán. Mỗi bounded context sở hữu dữ liệu của nó. |

---

## Phần 2 — Thiết kế Domain-Driven Chiến lược

### 2.1 Event Storming — Sự kiện Miền (Domain Events)

Liệt kê các Sự kiện Miền theo thứ tự thời gian khi chúng xảy ra trong quy trình kinh doanh.
Định dạng: Quá khứ (ví dụ: "OrderPlaced", "PaymentReceived").

| # | Sự kiện Miền | Được kích hoạt bởi | Mô tả |
|---|-------------|--------------|-------------|
| 1 | `UserRegistered` | Người dùng gửi biểu mẫu đăng ký | Email và username được xác thực, mật khẩu được mã hóa, hồ sơ người dùng được tạo |
| 2 | `UserLoggedIn` | Người dùng gửi thông tin đăng nhập | Email và mật khẩu được xác thực, token JWT được cấp |
| 3 | `UserProfileUpdated` | Người dùng được xác thực cập nhật hồ sơ | Tên hiển thị, tiểu sử, ảnh đại diện được cập nhật |
| 4 | `PostCreated` | Người dùng được xác thực gửi bài viết mới | Bài viết được tạo với tiêu đề, nội dung, danh mục, thẻ, thông tin tác giả |
| 5 | `PostPublished` | Đặt cờ xuất bản bài viết thành true | Bài viết trở thành công khai và xuất hiện trong danh sách |
| 6 | `PostUpdated` | Chủ sở hữu bài viết cập nhật bài viết | Tiêu đề, nội dung, danh mục, thẻ được cập nhật |
| 7 | `PostDeleted` | Chủ sở hữu bài viết xóa bài viết | Bài viết và tất cả bình luận/lượt thích liên quan bị xóa |
| 8 | `CommentAdded` | Người dùng được xác thực đăng bình luận | Bình luận được gắn với bài viết và người dùng, timestamp được ghi |
| 9 | `CommentDeleted` | Tác giả bình luận xóa bình luận | Bình luận bị xóa, thống kê được cập nhật |
| 10 | `PostLiked` | Người dùng được xác thực nhấp vào thích | Lượt thích được ghi lại cho (userId, postId), số lượt thích tăng |
| 11 | `PostUnliked` | Người dùng được xác thực nhấp vào bỏ thích | Lượt thích được xóa, số lượt thích giảm |
| 12 | `StatsViewed` | Người dùng xem chi tiết bài viết | Số bình luận và số lượt thích được trả về |
| 13 | `PostListRetrieved` | Người dùng xem trang chủ/feed | Danh sách bài viết được trả về với phân trang, lọc theo danh mục |

**Luồng Phụ thuộc Sự kiện:**
- `UserRegistered` → `UserLoggedIn` → `PostCreated`
- `PostCreated` → `PostPublished` hoặc `PostUpdated` hoặc `PostDeleted`
- `PostPublished` → `CommentAdded`, `PostLiked`, `StatsViewed`

### 2.2 Lệnh và Diễn viên

Những Lệnh nào kích hoạt các Sự kiện đó, và ai phát hành chúng?

| Lệnh | Diễn viên | Kích hoạt Sự kiện(s) |
|---------|-------|--------------------|
| `RegisterUser` | Người dùng Chưa xác thực | `UserRegistered` |
| `LoginUser` | Người dùng Chưa xác thực | `UserLoggedIn` |
| `UpdateProfile` | Người dùng Đã xác thực | `UserProfileUpdated` |
| `CreatePost` | Người dùng Đã xác thực | `PostCreated` |
| `PublishPost` | Tác giả Bài viết | `PostPublished` |
| `UpdatePost` | Tác giả Bài viết | `PostUpdated` |
| `DeletePost` | Tác giả Bài viết | `PostDeleted` |
| `AddComment` | Người dùng Đã xác thực | `CommentAdded` |
| `DeleteComment` | Tác giả Bình luận | `CommentDeleted` |
| `LikePost` | Người dùng Đã xác thực | `PostLiked` |
| `UnlikePost` | Người dùng Đã xác thực | `PostUnliked` |
| `QueryStats` | Bất kỳ Người dùng (Công khai) | `StatsViewed` |
| `ListPosts` | Bất kỳ Người dùng (Công khai) | `PostListRetrieved` |

### 2.3 Các Tổng hợp (Aggregates)

Nhóm các Lệnh và Sự kiện liên quan xung quanh các thực thể kinh doanh (Aggregates).

| Tổng hợp | Lệnh | Sự kiện Miền | Dữ liệu Sở hữu |
|-----------|----------|---------------|------------|
| **Người dùng** | RegisterUser, LoginUser, UpdateProfile | UserRegistered, UserLoggedIn, UserProfileUpdated | userId, username, email, password (hashed), displayName, bio, avatar, timestamps |
| **Bài viết** | CreatePost, PublishPost, UpdatePost, DeletePost, ListPosts | PostCreated, PostPublished, PostUpdated, PostDeleted, PostListRetrieved | postId, title, content, summary, authorId, category, tags, coverImage, published flag, timestamps |
| **Bình luận** | AddComment, DeleteComment | CommentAdded, CommentDeleted | commentId, postId, userId, content, timestamps |
| **Lượt thích** | LikePost, UnlikePost | PostLiked, PostUnliked | likeId, postId, userId, timestamp |
| **Thống kê Tương tác** | QueryStats (chỉ đọc) | StatsViewed | postId, commentCount, likeCount, được tính toán từ các tổng hợp Comment & Like |

### 2.4 Các Ngữ cảnh Giới hạn (Bounded Contexts)

Vẽ ranh giới xung quanh các Tổng hợp thuộc cùng một ngữ cảnh kinh doanh. Mỗi Ngữ cảnh Giới hạn = một dịch vụ tiềm năng.

| Ngữ cảnh Giới hạn | Tổng hợp | Trách nhiệm |
|-----------------|------------|----------------|
| **Quản lý Người dùng (Danh tính & Quyền truy cập)** | Người dùng | Quản lý thông tin người dùng, xác thực, cấp token JWT. Là tổng hợp gốc độc lập, sở hữu dữ liệu người dùng. |
| **Quản lý Bài viết (Nội dung)** | Bài viết | Quản lý vòng đời bài viết (CRUD), phân trang, lọc, tìm kiếm. Sở hữu dữ liệu bài viết hoàn toàn. Gọi ngữ cảnh Người dùng để làm giàu thông tin tác giả. |
| **Quản lý Tương tác (Bình luận & Lượt thích)** | Bình luận, Lượt thích, Thống kê Tương tác | Quản lý bình luận và tương tác (thích/bỏ thích). Sở hữu dữ liệu bình luận & lượt thích. Tính toán thống kê dựa trên dữ liệu của nó. Gọi ngữ cảnh Người dùng để làm giàu thông tin người bình luận. |
| **Gateway API (Định tuyến & Sáng tác)** | N/A (Tiện ích) | Định tuyến request từ frontend tới các dịch vụ tương ứng. Không sở hữu dữ liệu kinh doanh. |

**Trách nhiệm Ngữ cảnh:**
- **Quản lý Người dùng BC** → Quyền hạn trên danh tính & kiểm soát truy cập người dùng
- **Quản lý Bài viết BC** → Quyền hạn trên vòng đời nội dung bài viết  
- **Quản lý Tương tác BC** → Quyền hạn trên bình luận & lượt thích (sở hữu dữ liệu riêng biệt từ Bài viết)
- **Gateway** → Không logic kinh doanh, chỉ định tuyến & sáng tác request

### 2.5 Sơ đồ Ngữ cảnh (Context Map)

Hiển thị các mối quan hệ giữa các Ngữ cảnh Giới hạn.

```mermaid
graph LR
    subgraph Gateway["Gateway (Định tuyến/Tiện ích)"]
        GW["API Gateway"]
    end
    
    subgraph UserBC["Quản lý Người dùng BC"]
        User["Tổng hợp Người dùng<br/>(đăng ký, đăng nhập, hồ sơ)"]
    end
    
    subgraph PostBC["Quản lý Bài viết BC"]
        Post["Tổng hợp Bài viết<br/>(CRUD bài)"]
    end
    
    subgraph InteractionBC["Quản lý Tương tác BC"]
        Comment["Tổng hợp Bình luận & Lượt thích<br/>(bình luận, lượt thích, thống kê)"]
    end
    
    GW -->|Định tuyến| User
    GW -->|Định tuyến| Post
    GW -->|Định tuyến| Comment
    
    Post -->|"Thượng nguồn:<br/>GET /users/:id<br/>(làm giàu tác giả)"| User
    Comment -->|"Thượng nguồn:<br/>GET /users/:id<br/>(làm giàu người bình luận)"| User
    Comment -->|"Thượng nguồn:<br/>Tham chiếu postId<br/>(liên kết bình luận với bài)"| Post
    
    style GW fill:#e1f5ff
    style User fill:#f3e5f5
    style Post fill:#e8f5e9
    style Comment fill:#fff3e0
```

**Loại Mối quan hệ:** Upstream/Downstream, Customer/Supplier, Conformist, Anti-Corruption Layer (ACL), Shared Kernel, Open Host Service (OHS), Published Language.

| Thượng nguồn | Hạ nguồn | Loại Mối quan hệ | Giao tiếp |
|----------|------------|-------------------|---|
| Quản lý Người dùng BC | Quản lý Bài viết BC | Upstream/Downstream (OHS) | REST: `GET /users/:id` để làm giàu dữ liệu tác giả. Ngữ cảnh Người dùng xuất bản thông tin Người dùng dưới dạng ngôn ngữ công khai. |
| Quản lý Người dùng BC | Quản lý Tương tác BC | Upstream/Downstream (OHS) | REST: `GET /users/:id` để làm giàu dữ liệu người bình luận. Cùng ngôn ngữ công khai. |
| Quản lý Bài viết BC | Quản lý Tương tác BC | Upstream/Downstream (Conformist) | Ngữ cảnh Tương tác tuân thủ theo tham chiếu postId của ngữ cảnh Bài viết (được sở hữu bởi tổng hợp Bài viết). Không có cuộc gọi API; chỉ tham chiếu dữ liệu. |
| Gateway | Tất cả BC | N/A (Bộ sắp xếp) | Gateway định tuyến request; không có logic kinh doanh dùng chung. Mỗi BC có hợp đồng OpenAPI độc lập. |

**Quyết định Thiết kế Chính:**
- **Không Shared Kernel**: Mỗi BC có database riêng, không chia sẻ code hoặc schema dữ liệu.
- **Open Host Service (BC Người dùng)**: Ngữ cảnh Người dùng cung cấp endpoint `/users/:id` công khai để những ngữ cảnh khác làm giàu dữ liệu.
- **Conformist (Tương tác → Bài viết)**: BC Tương tác chỉ tham chiếu postId từ ngữ cảnh Bài viết; không có cuộc gọi API hay đồng bộ hóa.
- **Hướng tới hướng sự kiện**: Có thể thêm hàng đợi thư (Kafka/RabbitMQ) để xuất bản các sự kiện `PostCreated`, `CommentAdded`; các dịch vụ đăng ký để xử lý các tác dụng phụ.

---

## Phần 3 — Thiết kế Hướng Dịch vụ

### 3.1 Thiết kế Hợp đồng Thống nhất

Quy định Hợp đồng Dịch vụ cho mỗi Ngữ cảnh Giới hạn / dịch vụ.
Các đặc điểm kỹ thuật OpenAPI đầy đủ:
- [`docs/api-specs/user-service.yaml`](api-specs/user-service.yaml)
- [`docs/api-specs/post-service.yaml`](api-specs/post-service.yaml)
- [`docs/api-specs/comment-service.yaml`](api-specs/comment-service.yaml)

**Quản lý Người dùng BC → User Service:**

| Điểm cuối | Phương thức | Loại Phương tiện | Mã Phản hồi |
|----------|--------|------------|----------------|
| `/health` | GET | `application/json` | 200 |
| `/auth/register` | POST | `application/json` | 201, 400, 500 |
| `/auth/login` | POST | `application/json` | 200, 401, 400, 500 |
| `/users/me` | GET | `application/json` | 200, 401, 404, 500 |
| `/users/me` | PUT | `application/json` | 200, 400, 401, 500 |
| `/users/{id}` | GET | `application/json` | 200, 404, 500 |

**Quản lý Bài viết BC → Post Service:**

| Điểm cuối | Phương thức | Loại Phương tiện | Mã Phản hồi |
|----------|--------|------------|----------------|
| `/health` | GET | `application/json` | 200 |
| `/categories` | GET | `application/json` | 200, 500 |
| `/posts` | GET | `application/json` | 200, 500 |
| `/posts` | POST | `application/json` | 201, 400, 401, 500 |
| `/posts/{id}` | GET | `application/json` | 200, 404, 500 |
| `/posts/{id}` | PUT | `application/json` | 200, 400, 401, 403, 500 |
| `/posts/{id}` | DELETE | `application/json` | 200, 401, 403, 500 |
| `/posts/user/{userId}` | GET | `application/json` | 200, 500 |

**Quản lý Tương tác BC → Comment Service:**

| Điểm cuối | Phương thức | Loại Phương tiện | Mã Phản hồi |
|----------|--------|------------|----------------|
| `/health` | GET | `application/json` | 200 |
| `/posts/{postId}/comments` | GET | `application/json` | 200, 500 |
| `/posts/{postId}/comments` | POST | `application/json` | 201, 400, 401, 500 |
| `/comments/{id}` | DELETE | `application/json` | 200, 401, 403, 500 |
| `/posts/{postId}/like` | POST | `application/json` | 200, 401, 500 |
| `/posts/{postId}/like` | GET | `application/json` | 200, 401, 500 |
| `/posts/{postId}/stats` | GET | `application/json` | 200, 500 |
| `/stats/batch` | POST | `application/json` | 200, 400, 500 |

### 3.2 Thiết kế Logic Dịch vụ

Luồng xử lý nội bộ cho mỗi dịch vụ.

**User Service (Quản lý Người dùng BC):**

```mermaid
flowchart TD
    A["Nhận Request"] --> B{Điểm cuối?}
    B -->|/auth/register| C1["Xác thực đầu vào"]
    B -->|/auth/login| C2["Xác thực thông tin đăng nhập"]
    B -->|/users/me| C3{JWT hợp lệ?}
    B -->|/users/{id}| C4["Truy vấn công khai"]
    
    C1 --> D1{Email/username tồn tại?}
    D1 -->|Có| E1["Trả về 400"]
    D1 -->|Không| F1["Mã hóa mật khẩu"]
    F1 --> F2["Tạo người dùng"]
    
    C2 --> D2{Email tìm thấy?}
    D2 -->|Không| E2["Trả về 401"]
    D2 -->|Có| D3{Mật khẩu hợp lệ?}
    D3 -->|Không| E2
    D3 -->|Có| F3["Tạo JWT"]
    
    C3 -->|Không hợp lệ| E3["Trả về 401"]
    C3 -->|Hợp lệ| F4["Truy vấn từ DB"]
    
    C4 --> F5["Truy vấn từ DB"]
    
    F1 --> G["Lưu vào User DB"]
    F3 --> G
    F4 --> G
    F5 --> G
    
    G --> H["Trả về phản hồi JSON"]
```

**Post Service (Quản lý Bài viết BC):**

```mermaid
flowchart TD
    A["Nhận Request"] --> B{Điểm cuối & Phương thức?}
    B -->|GET /posts| C1["Truy vấn danh sách"]
    B -->|POST /posts| C2{JWT hợp lệ?}
    B -->|GET /posts/{id}| C3["Truy vấn theo ID"]
    B -->|PUT /posts/{id}| C4{JWT hợp lệ?}
    B -->|DELETE /posts/{id}| C5{JWT hợp lệ?}
    
    C1 --> D1["Áp dụng phân trang & bộ lọc"]
    D1 --> E1["Truy vấn Post DB"]
    
    C2 -->|Không hợp lệ| E2["Trả về 401"]
    C2 -->|Hợp lệ| F1["Tạo bài viết"]
    
    C4 -->|Không hợp lệ| E2
    C4 -->|Hợp lệ| F2{Kiểm tra quyền sở hữu}
    F2 -->|Không phải chủ| E3["Trả về 403"]
    F2 -->|Là chủ| F3["Cập nhật bài viết"]
    
    C5 -->|Không hợp lệ| E2
    C5 -->|Hợp lệ| F4{Kiểm tra quyền sở hữu}
    F4 -->|Không phải chủ| E3
    F4 -->|Là chủ| F5["Xóa bài viết"]
    
    E1 --> G["Làm giàu tác giả"]
    G --> H1["Gọi User Service GET /users/:id"]
    
    F1 --> I["Lưu vào Post DB"]
    F3 --> I
    F5 --> J["Xóa khỏi Post DB"]
    
    I --> H["Xây dựng Response DTO"]
    J --> H
    H1 --> H
    H --> K["Trả về JSON"]
```

**Comment Service (Quản lý Tương tác BC):**

```mermaid
flowchart TD
    A["Nhận Request"] --> B{Điểm cuối & Phương thức?}
    B -->|GET /posts/{postId}/comments| C1["Truy vấn danh sách"]
    B -->|POST /posts/{postId}/comments| C2{JWT hợp lệ?}
    B -->|DELETE /comments/{id}| C3{JWT hợp lệ?}
    B -->|POST /posts/{postId}/like| C4{JWT hợp lệ?}
    B -->|GET /posts/{postId}/stats| C5["Truy vấn thống kê"]
    
    C1 --> D1["Truy vấn theo postId"]
    D1 --> E1["Áp dụng phân trang"]
    
    C2 -->|Không hợp lệ| E2["Trả về 401"]
    C2 -->|Hợp lệ| F1["Xác thực nội dung"]
    F1 --> F2["Tạo bình luận"]
    
    C3 -->|Không hợp lệ| E2
    C3 -->|Hợp lệ| F3{Kiểm tra quyền sở hữu}
    F3 -->|Không phải tác giả| E3["Trả về 403"]
    F3 -->|Là tác giả| F4["Xóa bình luận"]
    
    C4 -->|Không hợp lệ| E2
    C4 -->|Hợp lệ| F5["Kiểm tra lượt thích tồn tại"]
    F5 -->|Tồn tại| F6["Xóa lượt thích"]
    F5 -->|Không tồn tại| F7["Thêm lượt thích"]
    
    C5 --> G["Đếm bình luận & lượt thích cho postId"]
    
    E1 --> H["Làm giàu người bình luận"]
    H --> H1["Gọi User Service GET /users/:id"]
    
    F2 --> I["Lưu bình luận vào DB"]
    F4 --> J["Xóa khỏi DB"]
    F6 --> K["Cập nhật Like DB"]
    F7 --> K
    G --> L["Tính toán thống kê"]
    
    I --> M["Xây dựng phản hồi"]
    J --> M
    K --> M
    H1 --> M
    L --> M
    M --> N["Trả về JSON"]
```
