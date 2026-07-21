# Yêu cầu phát triển ngày 21/07/2026

## 1. Mục tiêu
Refactor lại các câu lệnh SQL thuần (raw SQL) mang tính đặc thù của hệ quản trị CSDL PostgreSQL trong [users.service.ts](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/backend/src/users/users.service.ts) sang sử dụng API chuẩn của TypeORM để tương thích tốt với nhiều loại cơ sở dữ liệu khác nhau (MySQL, SQLite, MSSQL).

---

## 2. Chi tiết yêu cầu chức năng (Functional Requirements)

| # | Yêu cầu | Mô tả chi tiết | Độ ưu tiên | Tiêu chí nghiệm thu (Acceptance Criteria) |
|---|---------|----------------|:---:|------------------------------------------|
| **FR-1** | Loại bỏ `uuid_generate_v4()` | Thay thế câu lệnh INSERT SQL thuần gán vai trò (`UserRole`) có gọi hàm `uuid_generate_v4()` sang API `save()` của TypeORM. | P0 | - Không dùng câu lệnh `INSERT INTO "UserRole" ... VALUES (uuid_generate_v4(), ...)`<br>- Dùng Entity `UserRole` và Repository để lưu.<br>- Hoạt động độc lập không phụ thuộc vào extension sinh UUID của CSDL. |
| **FR-2** | Loại bỏ toán tử `= ANY($1)` | Thay thế câu lệnh SELECT SQL thuần lấy quyền truy cập (`ModelAccess`) sử dụng toán tử mảng `= ANY($1)` sang TypeORM QueryBuilder hoặc `In(...)` operator. | P0 | - Không dùng toán tử `= ANY($1)` đặc thù của PostgreSQL.<br>- Chuyển sang QueryBuilder hoặc API Repository dùng `In(...)` của TypeORM. |

---

## 3. Yêu cầu phi chức năng (Non-Functional Requirements)

| # | Phân nhóm | Chi tiết yêu cầu |
|---|-----------|------------------|
| **NFR-1** | Tính tương thích | Mã nguồn sau khi refactor phải chạy thành công trên cả PostgreSQL và SQLite (sử dụng cho môi trường phát triển cục bộ). |
| **NFR-2** | Hiệu năng | Đảm bảo tốc độ truy vấn phân quyền không bị suy giảm sau khi chuyển từ raw SQL sang TypeORM API. |

---

## 4. Các quyết định đã thống nhất (Decisions Made)

| # | Quyết định | Lý do & Giải thích | Ngày đưa ra |
|---|------------|--------------------|-------------|
| **D-1** | Sử dụng TypeORM API thay vì viết nhánh rẽ CSDL (`if dbType === ...`) | Việc dùng API chuẩn của TypeORM là cách sạch sẽ và bền vững nhất để hỗ trợ đa CSDL, tránh code phình to khi viết nhiều nhánh SQL thuần. | 21/07/2026 |

---

## 5. Câu hỏi cần làm rõ (Open Questions)

| # | Câu hỏi | Trạng thái |
|---|---------|:---:|
| **Q-1** | Có cần cài đặt kiểm thử tự động chạy trên SQLite để phòng tránh regression lỗi SQL không? | ❓ Chờ phản hồi |

---

## 6. Giải thích các khuyến nghị tối ưu (Clarifications)

### 6.1. Tối ưu Hiệu năng (Database Cache & Session API)

#### 📊 Phân tích hiện trạng (BA)

**Luồng xử lý hiện tại của mỗi API request:**

```
Client gửi Request (Bearer Token)
  → [1] JwtStrategy.validate() → query DB: findById (check Active)
  → [2] JwtStrategy.validate() → query DB: getUserRoles
  → [3] JwtStrategy.validate() → query DB: getUserPermissions (2 queries)
  → [4] GlobalPermissionsGuard.canActivate() → check permissions từ req.user
  → [5] Controller xử lý business logic → query DB: business data
```

**Kết quả đo đạc:** Mỗi request API tối thiểu cần **4 câu query DB** chỉ để kiểm tra xác thực và phân quyền, TRƯỚC KHI bắt đầu xử lý nghiệp vụ.

Khi user mở 1 trang (ví dụ: Danh sách Giao dịch), trình duyệt thường gọi 3-5 API song song → **12-20 query phân quyền** đến DB chỉ trong 1 giây.

---

#### 🏗️ Phân tích 3 phương án giải quyết (DBA)

| Tiêu chí | Phương án A: JWT Payload | Phương án B: In-Memory Cache | Phương án C: Giữ nguyên |
|----------|:---:|:---:|:---:|
| **DB Query/request** | 0 | 0 (cache hit) / 4 (cache miss) | 4 |
| **Độ phức tạp triển khai** | Thấp | Trung bình | Không cần |
| **Cập nhật quyền realtime** | ❌ Phải đăng nhập lại | ✅ Cache hết hạn 60s | ✅ Tức thì |
| **Kích thước token** | Tăng ~1-2KB | Không đổi | Không đổi |
| **Scale nhiều server** | ✅ Stateless | ❌ Mỗi server cache riêng | ✅ Stateless |
| **Cần thêm dependency** | Không | Không (dùng Map) | Không |
| **Phù hợp giai đoạn** | MVP / hệ thống nhỏ | Hệ thống trung bình | Prototype |

---

**Phương án A — JWT Payload (Session API):**
- Đưa `roles` và `permissions` vào JWT khi login.
- `JwtStrategy.validate()` chỉ giải mã token, **không query DB**.
- *Trade-off:* Khi Admin thay đổi quyền, user phải logout/login lại (hoặc chờ token hết hạn 60 phút).
- *Phù hợp:* Hệ thống nội bộ, ít thay đổi quyền, ưu tiên tốc độ tuyệt đối.

**Phương án B — In-Memory Cache (Map trên server):**
- Lần đầu query DB → lưu kết quả vào `Map<userId, {roles, permissions, expiry}>`.
- Các request sau lấy từ Map, không query DB. Tự xóa cache sau 60 giây.
- *Trade-off:* Quyền mới áp dụng chậm tối đa 60 giây. Nếu scale nhiều server phải dùng Redis.
- *Phù hợp:* Hệ thống trung bình, cần cân bằng giữa hiệu năng và tính chính xác.

**Phương án C — Giữ nguyên (Query DB mỗi request):**
- Đơn giản, chính xác tuyệt đối.
- *Trade-off:* Tải DB cao khi nhiều user cùng sử dụng.
- *Phù hợp:* Giai đoạn phát triển, số lượng user ít.

---

→ **Quyết định chọn Phương án B cải tiến (In-Memory Cache với Auto-Invalidation):**
- **Lý do:** Khi kiểm thử thực tế, phương án A (JWT Payload) gây ra lỗi trễ cập nhật nghiêm trọng (User bị 403 khi Admin đổi quyền do token cũ vẫn mang quyền cũ).
- **Cơ chế cải tiến:** 
  - Lưu cache quyền trên RAM Server (TTL 5 phút) để triệt tiêu query DB khi duyệt API.
  - Khi Admin gọi `updateRolePermissions`, thực hiện gọi `UsersService.clearPermissionsCache()` để xóa sạch cache trên RAM lập tức.
  - Request tiếp theo sẽ nạp lại quyền tươi nhất từ DB và lưu lại vào RAM.
  - Giao diện Frontend vẫn được cập nhật quyền mới realtime qua F5 hoặc reload trang (nhờ `/auth/me` luôn query DB trực tiếp).

#### ⚠️ Rủi ro & Biện pháp giảm thiểu của Phương án B

| # | Rủi ro | Mức độ | Biện pháp giảm thiểu |
|---|--------|:---:|---------------------|
| R-1 | Cache bị phình to bộ nhớ nếu số lượng người dùng quá lớn | 🟡 | TTL chỉ đặt 5 phút và lượng User trong hệ thống nội bộ rất nhỏ (< 1000 users) nên RAM tiêu thụ không đáng kể. |
| R-2 | Môi trường Cluster nhiều máy chủ (Multi-server) bị lệch cache | 🟡 | Hiện tại hệ thống chạy đơn máy chủ (Single instance). Nếu sau này scale-out nhiều máy chủ, sẽ chuyển Map tĩnh này sang sử dụng Redis Cache để đồng bộ toàn bộ cụm. |

### 6.2. Kiểm soát URL tham số động phức tạp (Path Parameters)

#### 📊 Phân tích hiện trạng (BA)

**Luồng xử lý hiện tại:**

```
Client truy cập URL (Ví dụ: /budget/transfers/d9b4b481-...)
  → [1] Sider Menu / URL change detection
  → [2] Layout.tsx check pathname
  → [3] Tước bỏ phần tử cuối cùng (ID/UUID) bằng parts.pop() nếu khớp Regex
  → [4] Đối chiếu RoutePath sạch (/budget/transfers) với permissions
  → [5] Chặn hiển thị hoặc cho phép Render page
```

**Đánh giá vấn đề:**
- **Giải thuật đơn giản (parts.pop()):** Chỉ tước bỏ được duy nhất 1 tham số động ở cuối đường dẫn (ví dụ: `/budget/transfers/:id`).
- **URL lồng nhau nhiều cấp (Nested Route):** Nếu hệ thống mở rộng và có URL lồng nhau như `/workflow/:workflowId/designer/:nodeId` hoặc `/budget/transfers/:id/details`, giải thuật `parts.pop()` sẽ chỉ loại bỏ được `:nodeId` hoặc `details`, để lại chuỗi không khớp CSDL như `/workflow/:workflowId/designer` hoặc `/budget/transfers/:id`.

**Ảnh hưởng đến nghiệp vụ:**
- Người dùng có quyền xem danh sách nhưng bị chặn khi bấm vào trang con lồng nhiều tham số động (False Negative - Chặn nhầm).
- Lỗi bảo mật nếu so khớp lỏng lẻo cho phép truy cập các trang con nhạy cảm (False Positive - Cho phép nhầm).

---

#### 🏗️ Phân tích phương án giải quyết (DBA)

| Tiêu chí | Phương án A: Regex Tĩnh (Từng Route) | Phương án B: Định nghĩa URL Pattern (DB) | Phương án C: Cấu hình Menu cha-con |
|----------|:---:|:---:|:---:|
| **DB Query/request** | 0 (Check hoàn toàn ở Frontend/Guard) | 1 query (Tìm pattern khớp nhất) | 0 |
| **Độ linh hoạt** | Thấp (Phải code thêm khi có Route mới) | Rất cao | Trung bình |
| **Khả năng scale** | Khó bảo trì khi nhiều URL lồng nhau | Dễ mở rộng cho hệ thống lớn | Dễ triển khai |
| **Phù hợp giai đoạn** | MVP / Hiện tại | Enterprise / Dài hạn | Giai đoạn tiếp theo |

---

**Phương án A — Regex Tĩnh (Hardcode Pattern):**
- Bổ sung các cấu hình regex cụ thể trong code frontend/backend cho các route lồng nhau đã biết.
- *Trade-off:* Tốn công bảo trì, dễ sót khi lập trình viên tạo mới route mà quên cập nhật cấu hình regex.

**Phương án B — Định nghĩa URL Pattern trong CSDL:**
- Thay vì lưu đường dẫn tĩnh `/workflow/list`, cột `RoutePath` trong bảng `AppMenu` hỗ trợ định dạng Regex hoặc Express-like path (ví dụ: `/workflow/:id/designer/:nodeId`).
- Khi check quyền, sử dụng một thư viện (như `path-to-regexp`) để khớp URL thực tế với pattern trong DB.
- *Trade-off:* Cần cập nhật cấu trúc bảng dữ liệu và logic truy vấn.

**Phương án C — So khớp thư mục cha tối đa (Prefix Match):**
- So khớp URL bằng cách kiểm tra tiền tố từ trái qua phải (ví dụ: `/budget/transfers/123/details` sẽ thử khớp `/budget/transfers/123`, sau đó khớp `/budget/transfers`).
- *Trade-off:* Có thể bị khớp nhầm nếu cấu trúc đặt tên thư mục không chuẩn.

---

#### 🎯 Khuyến nghị của BA & DBA

Đối với hệ thống **Thanh toán Nội bộ** (Internal Payment), đặc thù:
- Cấu trúc URL được tổ chức chặt chẽ theo nhóm chức năng rõ ràng.
- Số lượng các trang nested lồng nhiều cấp rất ít (chủ yếu là trang chi tiết hoặc designer).

→ **Phương án C (Prefix Match)** kết hợp cấu hình loại bỏ ID/UUID là giải pháp tối ưu nhất cho giai đoạn này vì nó không yêu cầu thay đổi cấu trúc DB, giải quyết được 95% trường hợp URL động mà không cần hardcode.

**Lộ trình triển khai đề xuất:**
1. Cải tiến giải thuật tách path trong `layout.tsx` và `global-permissions.guard.ts` để duyệt ngược từ phải qua trái, loại bỏ các đoạn là ID/UUID cho đến khi khớp với một Menu RoutePath hợp lệ trong danh sách menu đã nạp.

---

#### ⚠️ Rủi ro & Biện pháp giảm thiểu

| # | Rủi ro | Mức độ | Biện pháp giảm thiểu |
|---|--------|:---:|---------------------|
| R-1 | Khớp nhầm quyền khi đặt tên URL con trùng tiền tố với module khác | 🟡 | Đặt quy chuẩn đặt tên đường dẫn (Routing Convention) thống nhất cho dự án. |
| R-2 | URL lồng nhau không chứa ID (chỉ chứa text tĩnh) bị nhận diện sai | 🟡 | Khai báo rõ các biệt lệ (exception list) các sub-route tĩnh không cần check quyền. |

---

#### ❓ Câu hỏi cần làm rõ

| # | Câu hỏi | Trạng thái |
|---|---------|:---:|
| Q-1 | Hệ thống hiện tại có các URL con lồng nhau nào khác ngoài `/workflow/:id/designer` không? | ❓ Chờ phản hồi |
