# Requirement Discussion - 2026-07-20

## Yêu cầu ban đầu
1. **Thiết lập Rate Limiting**: Sử dụng `@nestjs/throttler` để bảo vệ API chống brute-force và spam request.
2. **Cơ chế Idempotency**: Ngăn chặn gửi trùng giao dịch (Double-submit prevention) cho luồng thanh toán.

## Quyết định (Decisions Made)
| # | Decision | Rationale | Date |
|---|----------|-----------|------|
| D-1 | Rate Limiting: Chỉ áp dụng cục bộ cho các API nhạy cảm (Login, Khởi tạo giao dịch). | Tránh ảnh hưởng lây lan và dễ kiểm soát cho các luồng quan trọng. | 2026-07-20 |
| D-2 | Idempotency: Client sinh `Idempotency-Key` gửi qua Header, Backend lưu trữ Key này. | Rõ ràng, dễ debug và giao phó việc tạo unique ID cho Frontend. | 2026-07-20 |
| D-3 | Storage: Sử dụng In-Memory Cache của Node.js (cả Throttler và Idempotency). | Hệ thống hiện tại chạy đơn node, chưa có/chưa cần thiết setup Redis để tiết kiệm resource. | 2026-07-20 |

## Functional Requirements
| # | Feature | Description | Priority | Acceptance Criteria |
|---|---------|-------------|----------|---------------------|
| FR-1 | Local Rate Limiting | Hạn chế spam request trên các API cụ thể (VD: /auth/login) | P0 | Trả về HTTP 429 Too Many Requests nếu vượt ngưỡng (VD: 5req/phút) |
| FR-2 | Idempotency Header | Chặn xử lý trùng lặp nếu API nhận được cùng một Idempotency-Key trong một khoảng thời gian | P0 | Trả về HTTP 409 Conflict hoặc cache lại kết quả cũ (HTTP 200) nếu request gửi lại |

## Non-Functional Requirements
| # | Category | Requirement |
|---|----------|-------------|
| NFR-1 | Performance | Sử dụng In-Memory, tránh ảnh hưởng đến thời gian response gốc |
| NFR-2 | Reliability | Nếu In-Memory bị reset (restart app) thì clear cache, chấp nhận rủi ro rất nhỏ vì chỉ giữ cache Idempotency trong vài phút |

## Yêu cầu bổ sung: Thay đổi URL chi tiết Tờ trình (Friendly URL Slugs)

### Nội dung thảo luận
Người dùng đề xuất thay đổi đường dẫn chi tiết của Tờ trình từ dạng UUID:
`http://localhost:3001/request/bac9f440-86ae-444b-bc0b-ef892aae1b50`
sang dạng mã số hiển thị thân thiện (Friendly URL / Transaction Code):
`http://localhost:3001/request/REQ_OPEX-28` (hoặc `http://localhost:3001/REQ_OPEX-28`).

### Đánh giá kỹ thuật & Tác động (BA & DBA Analysis)

#### 1. Khả năng thực hiện:
**Hoàn toàn khả thi.** Việc này giúp URL trở nên ngắn gọn, dễ đọc, dễ chia sẻ qua các kênh chat nội bộ và chuyên nghiệp hơn.

#### 2. Tác động kiến trúc & Dữ liệu (DBA Perspective):
- **Cột truy vấn:** Hiện tại thực thể `Request` không lưu trực tiếp mã `REQ_OPEX-28`, mà mã này được lưu ở cột `TransactionSEQ` thuộc bảng `Transaction` liên kết qua `TransactionNodeID`.
- **Hiệu năng truy vấn (Database Indexing):** 
  - *Vấn đề:* Cột `TransactionSEQ` hiện tại **chưa được đánh chỉ mục (Index)**. Nếu đổi URL và truy vấn theo mã này, DB sẽ phải quét toàn bộ bảng (Full Table Scan), gây nghẽn khi dữ liệu lớn.
  - *Giải pháp:* Phải thêm chỉ mục `@Index({ unique: true })` cho `TransactionSEQ` trong `Transaction.entity.ts` để đảm bảo truy vấn đạt tốc độ $O(1)$.
- **Tính duy nhất (Unique Constraint):** Đảm bảo cơ chế sinh `TransactionSEQ` là duy nhất tuyệt đối để tránh xung đột dữ liệu khi tìm kiếm.

#### 3. Tác động hệ thống & Mã nguồn (BA/BE/FE Perspective):
- **API Routing (Backend):**
  - Cần bổ sung thêm endpoint `/v1/requests/code/:code` bên cạnh `/v1/requests/:id` để hỗ trợ tìm kiếm theo mã số, giữ nguyên endpoint UUID cho các tác vụ nội bộ/tích hợp hệ thống khác.
  - Cần nới lỏng hoặc thay đổi validation ở DTO (thay vì bắt buộc `IsUUID()` thì chấp nhận định dạng chuỗi của mã số).
- **Frontend Routing:**
  - Thay đổi đường link điều hướng từ trang danh sách (Table link) truyền `TransactionSEQ` thay vì `id` lên URL.
  - Trong trang chi tiết `request/[id]/page.tsx`, khi gọi API lấy chi tiết, cần thay đổi API tương ứng để fetch theo mã số thay vì ID UUID.
- **An toàn bảo mật (Security - IDOR):**
  - *Vấn đề:* Mã số `REQ_OPEX-28` là tuần tự và dễ đoán hơn UUID rất nhiều. Người dùng có thể dễ dàng đoán và thử gõ `REQ_OPEX-29`, `REQ_OPEX-30`... để xem tờ trình của người khác.
  - *Giải pháp:* Bắt buộc luồng kiểm tra quyền hạn (Authorization) ở Backend phải chặt chẽ (chỉ cho phép Người tạo, Người duyệt, Người mua hàng, Admin truy cập), không được chủ quan dựa trên độ khó đoán của URL.

### Quyết định (Decision)
- **D-4**: Đồng ý triển khai URL thân thiện sử dụng `TransactionSEQ` thay cho UUID theo **Phương án B** với tiền tố `/transaction/[code]` (Ví dụ: `http://localhost:3001/transaction/REQ_OPEX-28`).
- **D-5**: Tạo một cổng điều phối chung (Dispatcher Router) trên Frontend tại `frontend/src/app/(modules)/transaction/[code]/page.tsx` để tự động render giao diện chi tiết dựa trên `TransactionTypeCode` trả về từ Backend.
- **D-6**: Phải tạo Index unique cho cột `TransactionSEQ` dưới DB và bắt buộc kiểm tra quyền truy cập (Access Control) trên API chi tiết chung.
- **D-7**: Thống nhất áp dụng **Giải pháp "Thiết kế Sẵn sàng" (Multi-Tenant Readiness)**: Không triển khai code chạy Multi-company/Multi-DB ngay lúc này để tránh over-engineering, nhưng thiết kế database (TypeORM) và logic phân quyền tập trung để sẵn sàng bổ sung cột `companyId` và bộ lọc tự động trong tương lai mà không phải sửa cấu trúc code.


## Chủ đề thảo luận: Phân quyền Hệ thống (System Authorization / RBAC)

### 1. Phân quyền cấp độ Giao dịch (Transaction-Level Access)
Thảo luận về việc tối giản điều kiện truy cập `hasAccess` bằng cách quy về cơ chế **Watcher (Người theo dõi)** kết hợp các vai trò cố định.

#### Phân tích phương án "Gộp tất cả vào isWatcher" (BA & DBA Perspective):
- **Ưu điểm (Tối giản - Caveman Principle):**
  - Giúp logic kiểm tra ở Backend cực kỳ đơn giản và đồng nhất: Chỉ cần check `isCreator || isBuyer || isApprover || isWatcher || isAdmin`.
  - Kiểm soát quyền truy cập rõ ràng (Explicit Permission). Đúng như người dùng nhận định: *Cùng phòng ban chưa chắc đã được xem tờ trình của nhau (do tính nhạy cảm về lương, thưởng, chi phí)*. Việc quy về `isWatcher` bắt buộc người tạo hoặc hệ thống phải chủ động "chia sẻ" (Add Watcher) mới xem được.
- **Nhược điểm & Hạn chế:**
  - Đối với các bộ phận chức năng cần xem diện rộng (như Kế toán thanh toán, CFO, Ban kiểm soát/Auditor), việc tạo hàng ngàn bản ghi `Watcher` thủ công hoặc tự động cho từng Tờ trình là không khả thi và gây phình to database.
- **Giải pháp đề xuất thiết kế lai (Hybrid Authorization Design):**
  1. **Quyền mặc định (Cá nhân):** Chỉ `Creator` (Người tạo), `Buyer` (Người mua hàng) và `Approvers` (Những người trong luồng duyệt) có quyền xem.
  2. **Quyền chia sẻ chỉ định (Ad-hoc Sharing):** Sử dụng cơ chế `Watcher`. Khi muốn cho ai xem thêm, người tạo hoặc admin chỉ cần add người đó vào danh sách Watcher của giao dịch đó. *Loại bỏ hoàn toàn cơ chế tự động cho xem nếu cùng phòng ban (`isSameDepartment`)*.
  3. **Quyền kiểm soát (Global/System Roles):** Các vai trò hệ thống như `ADMIN`, `CFO`, `ACCOUNTANT` (Kế toán) mặc nhiên có quyền đọc tất cả các giao dịch mà không cần add vào bảng Watcher.

---

### 2. Phân quyền cấp độ Module / Master Data / Trang chức năng (Page-Level Access)
Thảo luận về cách phân chia quyền truy cập các màn hình chức năng và dữ liệu danh mục (Master Data).

#### Đề xuất phân chia Role Matrix cho các Module:
| Module / Page | ADMIN | ACCOUNTANT / CFO | APPROVER (Manager) | USER (Employee) | Mô tả phân quyền |
|---|---|---|---|---|---|
| **System Config** (Tham số hệ thống) | 🟢 Write | 🔴 No Access | 🔴 No Access | 🔴 No Access | Chỉ duy nhất Admin hệ thống được sửa cấu hình. |
| **Workflow Engine** (Thiết kế quy trình) | 🟢 Write | 🔴 No Access | 🔴 No Access | 🔴 No Access | Chỉ Admin được chỉnh sửa sơ đồ React Flow và Status. |
| **Master Data** (Nhân sự, Phòng ban, Chức vụ) | 🟢 Write | 🟡 Read Only | 🔴 No Access | 🔴 No Access | Admin cập nhật danh mục; Kế toán được xem để đối chiếu; Nhân viên thường không cần xem. |
| **Budget (Ngân sách)** | 🟢 Write | 🟢 Write (CFO/Acct) | 🟡 Read (Quỹ của bộ phận) | 🔴 No Access | Phân quyền xem ngân sách theo Bộ phận sở hữu (Budget Owner) hoặc phòng ban liên quan. |
| **Giao dịch nghiệp vụ** (Tờ trình, Tạm ứng, Thanh toán) | 🟢 Read All | 🟢 Read All | 🟡 Read (Của bộ phận / Trong luồng) | 🟡 Read (Chỉ xem tờ trình của chính mình) | Nhân viên thường chỉ tương tác trên tờ trình mình tạo. |

#### Triển khai kỹ thuật (Technical Implementation):
- **Frontend (Page Guard):** Dùng Component wrapper (ví dụ: `<RoleGuard allowedRoles={['ADMIN']}>`) hoặc kiểm tra Route trong Next.js Middleware để ẩn/hiển thị các menu trên Sidebar và chặn truy cập URL trang Admin/Workflow.
- **Backend (API Guard):** Áp dụng `@UseGuards(RolesGuard)` và decorator `@Roles('ADMIN')` trên các Controller cấu hình (`system-config`, `workflow-designer`, `org`).

## Yêu cầu bổ sung 2: Ràng buộc 1-to-1 User/Employee & Cơ chế đồng bộ/Mapping SSO

### Nội dung thảo luận
1. **Ràng buộc Unique 1-to-1**: Mỗi User chỉ được liên kết với duy nhất 1 Employee và ngược lại. Khi thay đổi liên kết sang User hoặc Employee khác, chỉ cho phép nếu User/Employee mới đó chưa được gán cho ai. Có thể gán liên kết này từ màn hình quản lý User hoặc màn hình Employee đều được.
2. **Khắc phục lỗi gán Employee**: Hiện tại trên màn hình quản lý User khi gán Employee và lưu, hệ thống báo thành công nhưng dữ liệu không thay đổi. Cần kiểm tra lại API cập nhật User để nhận đúng `EmployeeID`.
3. **Thêm trường Email và Số điện thoại vào bảng User**: Khi tích hợp đồng bộ tự động SSO/LDAP trong tương lai, bảng `User` cần lưu thêm trường `Email` và `PhoneNumber` để phục vụ ánh xạ tự động với bảng `Employee`.
4. **Cơ chế đối chiếu Mapping tự động (SSO/Excel Import)**: Thiết lập màn hình quản lý cho phép Admin lựa chọn cấu hình mapping tự động (gợi ý tự động dựa trên Email, Mã NV hoặc Số điện thoại). Màn hình này sẽ có bảng dữ liệu hiển thị trạng thái đề xuất mapping (tương tự như màn hình import Excel) để Admin xem xét, tự chỉnh sửa (override) thủ công và nhấn phê duyệt để hoàn tất đồng bộ.

### Quyết định (Decision)
- **D-8**: Đồng ý bổ sung ràng buộc unique cho `EmployeeID` trong bảng `User` để ép buộc ràng buộc 1-to-1 ở mức Database.
- **D-9**: Bổ sung cột `Email` và `PhoneNumber` (hoặc `Phone`) vào bảng `User`.
- **D-10**: Thiết kế tài liệu luồng đồng bộ mapping SSO/LDAP kết hợp màn hình duyệt/mapping của Admin (Excel-like confirmation).

