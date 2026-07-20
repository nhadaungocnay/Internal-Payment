# Kiến trúc Hệ thống: Rate Limiting, Idempotency, Friendly URLs & Phân quyền Watcher

## 1. Tổng quan (Overview)
Hệ thống nâng cấp bổ sung 4 nhóm cơ chế cốt lõi để nâng cao tính bảo mật, hiệu năng và trải nghiệm người dùng:
1. **Rate Limiting**: Giới hạn tần suất gửi yêu cầu lên các API nhạy cảm (Đăng nhập, Tạo tờ trình) chống Spam và Brute-force.
2. **Idempotency**: Chống trùng lặp giao dịch (Double-submit) khi người dùng click gửi nhiều lần liên tiếp.
3. **Friendly URLs (Slug Routing)**: Chuyển đổi URL chi tiết từ dạng UUID phức tạp sang dạng mã số thân thiện (Ví dụ: `/transaction/REQ_OPEX-28`) thông qua cổng điều phối tập trung.
4. **System Authorization & Watchers**: Phân quyền lai (Hybrid RBAC + Watcher) bảo vệ dữ liệu ở cấp dòng (Row-level) tránh lỗ hổng IDOR, hỗ trợ cơ chế người theo dõi ad-hoc kiểu Jira.

---

## 2. Thiết kế chi tiết các Hợp phần

### 2.1 Cổng điều phối URL thân thiện (Friendly URL Dispatcher)
Thay vì định tuyến riêng lẻ từng module (`/request/[id]`, `/advance/[id]`), hệ thống sử dụng một Router chung tại `/transaction/[code]`.

```mermaid
sequenceDiagram
    participant User as Người dùng/Trình duyệt
    participant FE as Frontend Dispatcher Router<br/>(/transaction/[code])
    participant BE as Backend Controller<br/>(GET /v1/transactions/code/:code)
    participant DB as Database (Postgres)

    User->>FE: Truy cập /transaction/REQ_OPEX-28
    FE->>BE: Gọi API GET /v1/transactions/code/REQ_OPEX-28
    BE->>DB: Query Transaction (Left Join Business Payload)<br/>WHERE TransactionSEQ = 'REQ_OPEX-28'
    DB-->>BE: Trả về bản ghi (Transaction + Request data)
    BE-->>FE: Trả về JSON (kèm TransactionTypeCode = 'REQUEST')
    FE->>FE: Dynamic Render:<br/>Render component <RequestDetailView data={Payload} />
    FE-->>User: Hiển thị giao diện chi tiết Tờ trình Mua sắm
```

---

### 2.2 Luồng Phân quyền & Quản lý Watcher (Authorization Flow)
Mọi API truy cập chi tiết giao dịch phải đi qua bộ kiểm tra quyền hạn tập trung tại Backend trước khi trả về dữ liệu.

```mermaid
flowchart TD
    Request[Yêu cầu API GET /v1/transactions/code/:code] --> Guard[JWT Auth Guard]
    Guard --> CheckRole{User có là ADMIN/CFO/ACCOUNTANT?}
    CheckRole -- Yes --> Allow[Cho phép truy cập]
    CheckRole -- No --> QueryDB[Lấy Transaction & Request liên quan]
    
    QueryDB --> CheckAccess{Thỏa mãn 1 trong các điều kiện:<br/>- User = Người tạo (Creator)?<br/>- User = Người mua hàng (Buyer)?<br/>- User = Người duyệt hiện tại/lịch sử (Approver)?<br/>- User = Người theo dõi (Watcher)?}
    
    CheckAccess -- Yes --> Allow
    CheckAccess -- No --> Block[Trả về HTTP 403 Forbidden]
```

#### Thiết lập Watcher (Người theo dõi):
- Khi muốn chia sẻ quyền xem cho một người ngoài luồng duyệt, người dùng có thể add người đó làm **Watcher**.
- Hệ thống ghi nhận một bản ghi vào bảng trung gian `TransactionWatcher` liên kết `TransactionID` và `UserID`.

---

### 2.3 Bảo vệ API: Rate Limiting & Idempotency
- **Rate Limiting**: Sử dụng `@nestjs/throttler` In-Memory lưu số lượng request theo IP. Chặn trả về `429 Too Many Requests` nếu vượt ngưỡng.
- **Idempotency Interceptor**:
  - Nhận `Idempotency-Key` (dạng UUID) từ Request Header.
  - Sử dụng In-Memory Cache (TTL = 2 phút) để lưu trữ key và response.
  - Nếu trùng key: Trả về `409 Conflict` (hoặc trả lại cached response).

---

## 3. Bản đồ linh kiện & Luồng gọi (Component Diagram)

```mermaid
flowchart TD
    Client[Frontend Client] -->|Axios với Idempotency-Key & JWT| API[API Gateway / NestJS App]
    API --> RateLimiter[ThrottlerGuard]
    RateLimiter -- "Vượt ngưỡng (429)" --> Client
    RateLimiter --> Idempotency[IdempotencyInterceptor]
    Idempotency -- "Trùng Key (409)" --> Client
    Idempotency --> Router[Transaction Router]
    Router --> AuthGuard[Access Control Guard / Service Checker]
    AuthGuard -- "Không có quyền (403)" --> Client
    AuthGuard --> Controller[TransactionController]
    Controller --> DB[(Postgres DB)]
```
