# Frontend

> Ứng dụng giao diện người dùng cho Blog Platform — Cho phép người dùng đăng ký, đăng nhập, tạo/xem bài viết, bình luận và tương tác.

## Tổng quan

- **Vai trò**: Giao diện người dùng cho nền tảng blog xã hội
- **Công nghệ**: React 18 + Vite + React Router v6
- **Giao tiếp**: REST API qua API Gateway (cổng 8080)
- **Chứng thực**: JWT token được lưu trong localStorage

## Ngôn ngữ Công nghệ

| Thành phần  | Lựa chọn           |
|------------|----------------------|
| Framework  | React 18.3.1         |
| Build Tool | Vite 5.4.3           |
| Routing    | React Router v6.26.0 |
| Styling    | CSS (tùy chỉnh)      |
| Package Manager | npm           |

## Cấu trúc Dự án

```
frontend/
├── Dockerfile           # Image Docker cho production
├── nginx.conf           # Cấu hình Nginx proxy
├── package.json         # Phụ thuộc & scripts
├── vite.config.js       # Cấu hình Vite
├── index.html           # HTML entry point
├── readme.md            # Tài liệu này
└── src/
    ├── index.css            # CSS toàn cục
    ├── main.jsx             # React entry point
    ├── App.jsx              # Root component + routing
    ├── api.js               # API client (authAPI, postAPI, commentAPI)
    └── pages/               # Page components
        ├── Home.jsx         # Trang chủ (danh sách bài viết)
        ├── Login.jsx        # Trang đăng nhập
        ├── Register.jsx     # Trang đăng ký
        ├── CreatePost.jsx   # Tạo bài viết mới
        ├── EditPost.jsx     # Chỉnh sửa bài viết
        ├── PostDetail.jsx   # Xem chi tiết bài viết + bình luận
        └── Profile.jsx      # Hồ sơ người dùng
```

## Các Tính năng Chính

| Tính năng | Mô tả |
|----------|-------|
| **Đăng ký / Đăng nhập** | Tạo tài khoản người dùng mới hoặc đăng nhập với email & mật khẩu |
| **Trang chủ** | Danh sách bài viết xuất bản với phân trang, sắp xếp, lọc theo danh mục |
| **Tạo Bài viết** | Người dùng đã xác thực có thể tạo bài viết mới (tiêu đề, nội dung, danh mục, thẻ) |
| **Xem Bài viết** | Xem chi tiết bài viết: nội dung, tác giả, bình luận, lượt thích, thống kê |
| **Chỉnh sửa Bài viết** | Chủ sở hữu bài viết có thể cập nhật tiêu đề, nội dung, danh mục, thẻ |
| **Bình luận** | Người dùng có thể thêm/xóa bình luận trên bài viết |
| **Thích/Bỏ thích** | Người dùng có thể thích hoặc bỏ thích bài viết; xem số lượt thích |
| **Hồ sơ Người dùng** | Xem/cập nhật thông tin cá nhân (hiển thị tên, tiểu sử, ảnh đại diện) |
| **Quản lý Bài viết** | Xem danh sách bài viết của mình, chỉnh sửa, xóa |

## Biến Môi trường

| Biến | Mô tả | Mặc định |
|------|-------|---------|
| `API_BASE` | Đường dẫn cơ sở cho API calls | `/api` |
| `VITE_API_BASE_URL` | (Tùy chọn) URL Gateway nếu khác host | không cần |

**Lưu ý**: Toàn bộ API calls được định tuyến qua **API Gateway** tại `http://gateway:8080`. Trong Docker Compose, DNS sẽ phân giải tên dịch vụ `gateway` thành IP nội bộ.

## Chạy Dự án

### Sử dụng Docker (Khuyến nghị)

```bash
# Từ thư mục gốc của dự án
docker compose up frontend --build
```

Frontend sẽ khả dụng tại: `http://localhost:3000`

### Chạy Cục bộ (Phát triển)

```bash
# Cài đặt phụ thuộc
npm install

# Chạy dev server (Vite)
npm run dev
```

Dev server khả dụng tại: `http://localhost:5173` (cổng Vite mặc định)

> **Lưu ý** : Khi chạy cục bộ, hãy đảm bảo các dịch vụ backend (Gateway tại 8080, User Service tại 5001, Post Service tại 5002, Comment Service tại 5003) đang chạy.

## Build Cho Production

```bash
# Xây dựng assets tối ưu
npm run build

# Xem kết quả preview
npm run preview
```

Output: `dist/` — các file static được Nginx phục vụ trong Docker.

## API Endpoints Được Gọi

Frontend gọi các endpoint sau thông qua Gateway (`/api`):

### Auth API (User Service)

| Phương thức | Endpoint | Mô tả | Yêu cầu Chứng thực |
|-------------|----------|-------|:------:|
| POST | `/auth/register` | Đăng ký người dùng mới | ❌ |
| POST | `/auth/login` | Đăng nhập → nhận JWT | ❌ |
| GET | `/users/me` | Lấy hồ sơ người dùng hiện tại | ✅ |
| PUT | `/users/me` | Cập nhật hồ sơ | ✅ |
| GET | `/users/{id}` | Lấy thông tin người dùng công khai | ❌ |

### Post API (Post Service)

| Phương thức | Endpoint | Mô tả | Yêu cầu Chứng thực |
|-------------|----------|-------|:------:|
| GET | `/posts` | Danh sách bài viết (phân trang, lọc) | ❌ |
| POST | `/posts` | Tạo bài viết mới | ✅ |
| GET | `/posts/{id}` | Lấy chi tiết bài viết | ❌ |
| PUT | `/posts/{id}` | Cập nhật bài viết | ✅ |
| DELETE | `/posts/{id}` | Xóa bài viết | ✅ |

### Comment API (Comment Service)

| Phương thức | Endpoint | Mô tả | Yêu cầu Chứng thực |
|-------------|----------|-------|:------:|
| GET | `/posts/{postId}/comments` | Danh sách bình luận | ❌ |
| POST | `/posts/{postId}/comments` | Thêm bình luận | ✅ |
| DELETE | `/comments/{id}` | Xóa bình luận | ✅ |
| POST | `/posts/{postId}/like` | Thích bài viết | ✅ |
| GET | `/posts/{postId}/stats` | Lấy thống kê bài viết | ❌ |

> Chi tiết OpenAPI: [`docs/api-specs/`](../../docs/api-specs/)

## Lưu ý Thực thi

- **Chứng thực**: JWT token được lưu trong `localStorage['token']` sau khi đăng nhập; được gửi trong header `Authorization: Bearer <token>` cho các request yêu cầu chứng thực
- **Xử lý Lỗi**: Các API errors được bắt và hiển thị cho người dùng thông qua UI
- **CORS**: API Gateway xử lý CORS; frontend + gateway chạy trên cùng Docker network nên không có vấn đề CORS
- **Phân trang**: Danh sách bài viết hỗ trợ phân trang thông qua query params (`?page=1&limit=10`)
- **Kiểm tra Sức khỏe**: Gateway hiển thị `/health` endpoint; frontend có thể dùng để kiểm tra kết nối backend

## Kiểm tra Cục bộ

```bash
# Sau khi chạy frontend (npm run dev), mở browser:
http://localhost:5173

# Hoặc qua Docker:
http://localhost:3000
```

Trình duyệt sẽ yêu cầu:
1. Đăng ký → Tạo tài khoản
2. Đăng nhập → Nhận JWT
3. Trang chủ → Duyệt bài viết (công khai)
4. Tạo bài viết → Gửi yêu cầu POST (đã xác thực)
5. Xem chi tiết → Hiển thị bình luận, thích, thống kê
6. Hồ sơ → Cập nhật tên hiển thị, tiểu sử, ảnh đại diện