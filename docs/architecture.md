# 🏗️ Kiến trúc Hệ thống

## 1. Tổng quan

**Mục đích**: Cung cấp kiến trúc microservices có khả năng mở rộng, lỏng lẻo cho Nền tảng Blog Xã hội nơi người dùng có thể tạo, chia sẻ và tương tác với các bài viết blog.

**Các Mục tiêu Chính**:
- **Khả năng mở rộng**: Mỗi dịch vụ co giãn độc lập dựa trên nhu cầu (các dịch vụ Post/Comment xử lý lưu lượng cao).
- **Độ tin cậy**: Cách ly dịch vụ đảm bảo một sự cố dịch vụ không làm sập toàn bộ hệ thống.
- **Khả năng bảo trì**: Ranh giới Domain-Driven Design làm cho tổ chức code rõ ràng và trách nhiệm team rõ ràng.
- **Tính mở rộng**: Nền tảng kiến trúc hướng sự kiện hỗ trợ xử lý không đồng bộ trong tương lai (thông báo, phân tích).

**Người dùng Mục tiêu**: Blog viết và những người tiêu dùng nội dung những người coi trọng trải nghiệm tạo bài và tương tác phản ứng nhanh.

## 2. Lựa chọn Mô hình

Chọn mô hình dựa trên lý luận kinh doanh/kỹ thuật từ phân tích của bạn.

| Mô hình | Được Chọn? | Lý luận Kinh doanh/Kỹ thuật |
|---------|-----------|----------------------------------|
| **Gateway API** | ✅ Có | Điểm vào duy nhất cho tất cả request khách hàng; đơn giản hóa định tuyến, cho phép các mối quan tâm xuyên suốt (sáng tác xác thực, giới hạn tốc độ). Tách frontend khỏi thay đổi topology dịch vụ backend. |
| **Database theo Dịch vụ** | ✅ Có | Sự tự chủ chặt chẽ giữa các ngữ cảnh giới hạn; mỗi dịch vụ kiểm soát schema dữ liệu riêng của nó. Hỗ trợ co giãn độc lập (DB Post/Comment xử lý tải cao hơn). Ngăn chặn kết cặp chặt chẽ thông qua DB được chia sẻ. |
| **Database Được chia sẻ** | ❌ Không | Vi phạm nguyên tắc microservices về sự độc lập dịch vụ; tạo kết cặp chặt chẽ giữa các dịch vụ; làm phức tạp tiến hóa schema và co giãn. |
| **Saga** | ❌ Không | Không bắt buộc — giao dịch được cục bộ hóa trong ranh giới dịch vụ. Ví dụ: Tạo bài viết là nguyên tử trong Post Service; không cần giao dịch phân tán giữa dịch vụ. |
| **Hướng sự kiện / Message Queue** | 🔄 Tương lai | Kiến trúc hiện tại sử dụng REST đồng bộ. Cải tiến trong tương lai: Kafka/RabbitMQ cho các sự kiện `PostCreated`, `CommentAdded`; cho phép xử lý không đồng bộ (thông báo, phân tích), eventual consistency. |
| **CQRS** | ❌ Không | Kỹ thuật quá thiết kế cho phạm vi hiện tại. Các mô hình đọc/ghi đơn giản theo dịch vụ đủ. Eventual consistency thông qua REST polling chấp nhận được. Có thể thêm CQRS sau nếu cần phân tích đọc nhiều. |
| **Circuit Breaker** | ✅ Lên kế hoạch | Các cuộc gọi giữa các dịch vụ (Post → User, Comment → User) nên triển khai circuit breaker để thất bại một cách dễ chịu nếu thượng nguồn không khả dụng. Cơ sở retry-với-exponential-backoff cho v1. Sử dụng thư viện `opossum` hoặc tương tự trong v2. |
| **Dịch vụ Đăng ký / Phát hiện** | ✅ Có | Docker Compose DNS xử lý phát hiện dịch vụ (tên dịch vụ phân giải thành IP nội bộ). Đủ cho triển khai phát triển/cục bộ. Tương lai: Consul hoặc phát hiện dịch vụ Kubernetes cho sản xuất. |

**Tài liệu tham khảo**: *Microservices Patterns* — Chris Richardson (chương về phân rã, quản lý dữ liệu, mô hình giao tiếp).

---

## 3. Các Thành phần Hệ thống

| Thành phần | Trách nhiệm | Ngăn xếp Công nghệ | Cổng |
|-----------|-----------------|-----------|------|
| **Frontend** | Giao diện người dùng cho nền tảng blog (duyệt bài viết, tạo, bình luận, thích) | React 18 + Vite + Nginx | 3000 |
| **API Gateway** | Định tuyến request từ frontend tới các dịch vụ phù hợp; tùy chọn auth/rate limiting | Express.js 4 + Node.js 20 | 8080 |
| **User Service** | Xác thực (đăng ký, đăng nhập), quản lý hồ sơ người dùng, nguồn nhân duy nhất | Express.js 4 + MongoDB 7 + JWT | 5001 |
| **Post Service** | CRUD bài viết, danh mục, phân trang, tìm kiếm toàn văn bản, làm giàu tác giả | Express.js 4 + MongoDB 7 | 5002 |
| **Comment Service** | CRUD bình luận, thích/bỏ thích, thống kê tương tác | Express.js 4 + MongoDB 7 | 5003 |
| **Cơ sở dữ liệu** | Ba phiên bản MongoDB riêng biệt theo Docker Compose DNS | MongoDB 7 | 27017 (mỗi) |
| **Mạng Docker** | Giao tiếp dịch vụ sang dịch vụ nội bộ thông qua tên máy chủ DNS | Docker Compose | N/A |

## 4. Mô hình Giao tiếp

Mô tả cách các dịch vụ giao tiếp:

- **Đồng bộ**: Các cuộc gọi REST API qua HTTP giữa các dịch vụ (User ← Các dịch vụ Post/Comment gọi `GET /users/:id`)
- **Phát hiện Dịch vụ**: Docker Compose DNS (tên dịch vụ: `user-service`, `post-service`, `comment-service`)
- **Xác thực**: Token JWT được cấp bởi User Service; được xác thực độc lập bởi các dịch vụ Post/Comment (JWT_SECRET được chia sẻ)
- **Làm giàu Dữ liệu**: Các dịch vụ Post và Comment gọi User Service để tìm nạp thông tin tác giả/người bình luận và làm giàu phản hồi

### Ma trận Giao tiếp Giữa các Dịch vụ

| Từ → Tới | Frontend | Gateway | User Service | Post Service | Comment Service | MongoDB |
|-----------|----------|---------|---|---|---|---|
| **Frontend** | — | HTTP REST | ❌ | ❌ | ❌ | ❌ |
| **Gateway** | ← | — | HTTP REST | HTTP REST | HTTP REST | ❌ |
| **User Service** | ❌ | ❌ | — | Truy vấn (`/users/:id`) | Truy vấn (`/users/:id`) | SQL/Mongoose |
| **Post Service** | ❌ | ← | HTTP REST (làm giàu) | — | Tham chiếu postId | SQL/Mongoose |
| **Comment Service** | ❌ | ← | HTTP REST (làm giàu) | Tham chiếu postId | — | SQL/Mongoose |
| **MongoDB** | ❌ | ❌ | ← | ← | ← | — |

**Quyết định Thiết kế Chính**:
- **Đồng bộ-trước tiên**: Chưa có hàng đợi thư (có thể thêm cho các sự kiện `PostCreated`, `CommentAdded` trong tương lai)
- **Xác thực JWT**: Mỗi dịch vụ xác thực token độc lập (User Service là thượng nguồn để xác thực token)
- **Không shared Database**: Tách biệt database nghiêm ngặt theo dịch vụ
- **Khả năng phục hồi**: Các dịch vụ bị lỗi độc lập; Gateway có thể trả về kết quả một phần hoặc circuit-break

## 5. Luồng Dữ liệu

Mô tả luồng yêu cầu điển hình:

### Các Luồng Điển hình:

**Luồng 1: Đăng ký/Đăng nhập Người dùng**
```
Người dùng → Frontend → Gateway → User Service → User DB (đăng ký/đăng nhập)
                                                ← JWT Token ← User Service ← Gateway ← Frontend
```

**Luồng 2: Tạo Bài viết**
```
Người dùng (được xác thực) → Frontend → Gateway → Post Service (xác thực JWT) → Post DB (tạo)
                                              ↑ (làm giàu tùy chọn) ↓
                                         User Service (GET /users/:id cho thông tin tác giả)
                                ← Phản hồi bài viết ← Gateway ← Frontend
```

**Luồng 3: Xem Bài viết với Bình luận**
```
Người dùng → Frontend → Gateway → Post Service (GET /posts) → Post DB (truy vấn + phân trang)
                                      ↓ (làm giàu tác giả)
                                 User Service → User DB
                   → Comment Service (GET /posts/{id}/comments) → Comment DB
                                      ↓ (làm giàu người bình luận)
                                      User Service → User DB
            ← Bài viết + bình luận (làm giàu) ← Gateway ← Frontend
```

**Luồng 4: Thích/Bỏ thích Bài viết**
```
Người dùng (được xác thực) → Frontend → Gateway → Comment Service (xác thực JWT) → Like DB (upsert/xóa)
                                                    ↓ (đọc thống kê)
                                               Comment DB (đếm bình luận)
            ← {liked: true/false, likeCount: N} ← Gateway ← Frontend
```

## 6. Sơ đồ Kiến trúc

```mermaid
graph TB
    subgraph Client["Lớp Khách hàng"]
        U["Người dùng / Trình duyệt"]
    end
    
    subgraph Frontend["Lớp Frontend"]
        FE["React + Vite + Nginx:3000"]
    end
    
    subgraph Gateway["API Gateway"]
        GW["Express Gateway:8080<br/>(định tuyến, sáng tác request)"]
    end
    
    subgraph Services["Lớp Microservices"]
        US["User Service:5001<br/>(Xác thực, Hồ sơ)<br/>Node.js + Express"]
        PS["Post Service:5002<br/>(CRUD Bài viết)<br/>Node.js + Express"]
        CS["Comment Service:5003<br/>(Bình luận, Lượt thích, Thống kê)<br/>Node.js + Express"]
    end
    
    subgraph Data["Lớp Dữ liệu"]
        UDB["User DB<br/>MongoDB:27017"]
        PDB["Post DB<br/>MongoDB:27017"]
        CDB["Comment DB<br/>MongoDB:27017"]
    end
    
    subgraph Network["Mạng Docker Compose (DNS Nội bộ)"]
        DNS["Phát hiện Dịch vụ<br/>(user-service, post-service,<br/>comment-service)"]
    end
    
    U -->|HTTP| FE
    FE -->|HTTP REST| GW
    GW -->|Định tuyến| US
    GW -->|Định tuyến| PS
    GW -->|Định tuyến| CS
    
    US -.->|GET /users/:id| US
    PS -.->|GET /users/:id| US
    CS -.->|GET /users/:id| US
    
    US --> UDB
    PS --> PDB
    CS --> CDB
    
    US -.-> DNS
    PS -.-> DNS
    CS -.-> DNS
    GW -.-> DNS
    
    style Client fill:#e3f2fd
    style Frontend fill:#f3e5f5
    style Gateway fill:#fff3e0
    style Services fill:#e8f5e9
    style Data fill:#fce4ec
    style Network fill:#f1f8e9
```

**Điểm nổi bật Kiến trúc**:
- **Tách biệt Mối quan tâm**: Mỗi ngữ cảnh giới hạn có dịch vụ và database riêng của nó
- **Kết cặp Lỏng lẻo**: Các dịch vụ giao tiếp thông qua REST; không có trạng thái dùng chung
- **Khả năng mở rộng Theo chiều ngang**: Mỗi dịch vụ có thể được sao chép độc lập
- **Khả năng phục hồi**: Cách ly dịch vụ; suy giảm dễ chịu nếu một dịch vụ bị lỗi

## 7. Triển khai

- **Đóng gói hóa**: Tất cả các dịch vụ được đóng gói hóa bằng Docker (Dockerfile trong thư mục mỗi dịch vụ)
- **Điều phối**: Docker Compose cho phát triển cục bộ và kiểm tra
- **Lệnh**: Lệnh duy nhất để triển khai toàn bộ hệ thống:
  ```bash
  docker compose up --build
  ```
- **Kiểm tra Sức khỏe Dịch vụ**: Mỗi dịch vụ hiển thị `GET /health` → `{"status": "ok"}`
- **Mạng lưới**: Docker Compose tạo mạng cách ly; các dịch vụ giao tiếp thông qua tên máy chủ DNS (ví dụ: `http://user-service:5001`)
- **Khối lượng**: Khối lượng được gắn tùy chọn cho dữ liệu MongoDB (phát triển có thể sử dụng lưu trữ trong bộ nhớ hoặc tạm thời)

## 8. Khả năng mở rộng & Khả năng chịu lỗi

### Khả năng mở rộng Theo chiều ngang

- **Co giãn Theo dịch vụ**: Mỗi microservice có thể được co giãn độc lập dựa trên nhu cầu
  - Ví dụ: Nếu Comment Service có tải cao, sinh ra nhiều phiên bản mà không ảnh hưởng đến Post Service
  - Triển khai: `docker compose up --scale comment-service=3` (có bộ cân bằng tải phía trước)

- **Co giãn Cơ sở dữ liệu**: Mỗi phiên bản MongoDB độc lập; có thể thêm sharding cho mỗi dịch vụ nếu cần

### Khả năng chịu lỗi

- **Cách ly Dịch vụ**: Nếu User Service bị sự cố:
  - Các dịch vụ Post/Comment vẫn có thể phục vụ dữ liệu POST (cached hoặc không có thông tin làm giàu)
  - Frontend có thể hiển thị bài viết mà không có chi tiết tác giả (suy giảm dễ chịu)
  
- **Logic Retry**: Các cuộc gọi giữa các dịch vụ (ví dụ: Post → User) triển khai retry với exponential backoff
  - Hết thời gian chờ: 5 giây mỗi lệnh gọi; thất bại nhanh nếu User Service không khả dụng
  
- **Kiểm tra Sức khỏe**: Giám sát bên ngoài có thể hỏi các điểm cuối `/health`
  - Điều phối vùng chứa (tương lai: Kubernetes) có thể khởi động lại tự động các dịch vụ bị lỗi
  
- **Tính nhất quán Dữ liệu**: Mô hình eventual consistency được chấp nhận
  - Ví dụ: Thống kê lượt thích có thể bị trễ một chút; không quan trọng cho UX
  
### Cải tiến Tương lai

- **Circuit Breaker**: Thêm thư viện như `opossum` hoặc `resilience4j` để phát hiện lỗi tự động
- **Bộ nhớ đệm**: Lớp Redis phía trước User Service để giảm tải
- **Message Queue**: Người nhận sự kiện (Kafka/RabbitMQ) để xử lý sự kiện không đồng bộ
- **Quan sát được**: Phân tán theo dõi (Jaeger), đăng nhập (ELK), số liệu (Prometheus)