---
name: business-doc-generator
description: >
  Code-to-Business Document Generator Skill.
  Automatically triggers when user calls [DOC_GEN] or when user requests to
  "viết tài liệu nghiệp vụ", "generate business document", "tạo BRD",
  "đặc tả chức năng", "functional spec" for a specific module or feature.
  Reads source code and GitNexus intelligence to produce standardized
  Business Requirement Documents (BRD) in Vietnamese.
---

# Code → Business Document Generator

> **Layer 2 Workflow Skill.** Triggered by `[DOC_GEN]` keyword or when user requests
> business documentation for a module. Mode: **📦 SYNC** — writes only to
> `InternalPaymentSystem/` documentation, never source code.

---

## Trigger Conditions

This skill activates when **any** of the following is true:

1. User explicitly calls `[DOC_GEN]` keyword followed by a module/feature name.
2. User mentions: "viết tài liệu nghiệp vụ", "tạo BRD", "đặc tả chức năng",
   "functional spec", "business document", "tài liệu business".

**Input format:** `[DOC_GEN] <module_name>` or `[DOC_GEN] <file_path>`

Examples:
- `[DOC_GEN] transaction` → Tạo tài liệu nghiệp vụ cho module Transaction
- `[DOC_GEN] auth` → Tạo tài liệu nghiệp vụ cho module Xác thực & Phân quyền
- `[DOC_GEN] backend/src/modules/budget/` → Tạo tài liệu từ thư mục cụ thể

---

## Workflow Steps (MANDATORY — Thực hiện tuần tự)

### Step 1: Xác định phạm vi (Scope Identification)

1. Parse tên module hoặc đường dẫn từ input của user.
2. Xác định thư mục chứa mã nguồn liên quan:
   - Backend: `backend/src/modules/<module>/` hoặc `backend/src/<module>/`
   - Frontend: `frontend/src/app/(modules)/<module>/`
   - Entities: `backend/src/entities/`
3. Liệt kê tất cả file liên quan bằng `list_dir`.

### Step 2: Khai thác Code Intelligence (GitNexus)

Sử dụng GitNexus MCP tools theo thứ tự ưu tiên:

1. **`query({search_query: "<module_name>"})`** → Tìm tất cả execution flows liên quan.
2. **`context({name: "<ServiceName>"})`** → Lấy chi tiết về service chính:
   - Danh sách phương thức (methods).
   - Các callers và callees (ai gọi, gọi ai).
   - Các execution flows mà service tham gia.
3. **`explain({target: "<controller_file>"})`** → Lấy giải thích về API endpoints.
4. **GitNexus Resources:**
   - `gitnexus://repo/Internal-Payment/processes` → Liệt kê tất cả luồng chạy.
   - `gitnexus://repo/Internal-Payment/process/<flow_name>` → Chi tiết từng luồng.

### Step 3: Đọc mã nguồn chi tiết (Source Code Analysis)

Đọc lần lượt các file sau bằng `view_file`:

1. **Entity files** (`*.entity.ts`) → Bóc tách cấu trúc bảng CSDL.
2. **Controller files** (`*.controller.ts`) → Bóc tách API endpoints, HTTP methods, decorators.
3. **Service files** (`*.service.ts`) → Bóc tách business logic, validation rules, error handling.
4. **DTO files** (`*.dto.ts`) → Bóc tách dữ liệu đầu vào/đầu ra.
5. **Frontend page files** (`page.tsx`) → Bóc tách giao diện người dùng, các nút chức năng.

### Step 4: Chuyển đổi thuật ngữ (Technical → Business Translation)

Áp dụng bảng chuyển đổi thuật ngữ sau:

| Thuật ngữ Kỹ thuật | Thuật ngữ Nghiệp vụ (Tiếng Việt) |
|---------------------|-----------------------------------|
| `Entity` / `Table` | Thực thể dữ liệu / Bảng lưu trữ |
| `@PrimaryGeneratedColumn('uuid')` | Mã định danh tự sinh (UUID) |
| `@Column({ nullable: true })` | Trường không bắt buộc |
| `@Column({ unique: true })` | Trường duy nhất (không trùng lặp) |
| `@ManyToOne` / `FK` | Liên kết tham chiếu đến |
| `@CreateDateColumn` | Ngày tạo (tự động ghi nhận) |
| `@UpdateDateColumn` | Ngày cập nhật cuối (tự động ghi nhận) |
| `GET /endpoint` | Truy vấn / Xem danh sách |
| `POST /endpoint` | Tạo mới |
| `PUT /endpoint/:id` | Cập nhật |
| `DELETE /endpoint/:id` | Xóa |
| `throw new ConflictException(...)` | Từ chối thao tác: Dữ liệu bị trùng lặp |
| `throw new NotFoundException(...)` | Từ chối thao tác: Không tìm thấy dữ liệu |
| `throw new ForbiddenException(...)` | Từ chối truy cập: Không đủ quyền |
| `throw new UnauthorizedException(...)` | Yêu cầu đăng nhập |
| `@UseGuards(JwtAuthGuard)` | Yêu cầu xác thực người dùng |
| `@Permissions({...})` | Yêu cầu phân quyền theo vai trò |
| `bcrypt.hash(...)` | Mã hóa mật khẩu (không thể giải mã ngược) |
| `if (!entity.Active)` | Kiểm tra tài khoản/đối tượng đang hoạt động |
| `QueryBuilder` / `find()` | Truy vấn dữ liệu |
| `save()` | Lưu trữ / Cập nhật |
| `delete()` | Xóa khỏi hệ thống |
| `transaction` (DB) | Giao dịch CSDL (đảm bảo toàn vẹn) |
| `middleware` / `guard` | Bộ kiểm soát truy cập |
| `interceptor` | Bộ xử lý trung gian |
| `CanRead / CanCreate / CanUpdate / CanDelete` | Quyền Xem / Thêm / Sửa / Xóa |

### Step 5: Sinh tài liệu (Document Generation)

Tạo file Markdown tại:
`InternalPaymentSystem/<ModuleName>/BRD_<ModuleName>.md`

Sử dụng **Template đầu ra bắt buộc** ở phần dưới.

---

## Output Template (MANDATORY — 8 Sections)

Tài liệu nghiệp vụ sinh ra **PHẢI** bao gồm đầy đủ 8 section sau:

---

### Section 1: Trang bìa & Tổng quan

```markdown
# [TÊN MODULE VIẾT HOA] — Tài liệu Đặc tả Nghiệp vụ (BRD)

| Thông tin | Giá trị |
|-----------|---------|
| **Hệ thống** | Thanh toán Nội bộ (Internal Payment System) |
| **Module** | [Tên Module] |
| **Phiên bản** | v1.0 |
| **Ngày tạo** | [yyyy-MM-dd] |
| **Nguồn dữ liệu** | Source Code — auto-generated by [DOC_GEN] |
| **Trạng thái** | 📋 Bản nháp tự động — Cần BA review |

## 1. Tổng quan Nghiệp vụ (Business Overview)

[Mô tả module này phục vụ bài toán nghiệp vụ gì, ai sử dụng, vai trò trong hệ thống tổng thể]
```

**Hướng dẫn:**
- Viết bằng ngôn ngữ BA dễ hiểu, KHÔNG dùng thuật ngữ kỹ thuật.
- Nêu rõ module này là "trái tim", "bộ não", hay "cánh tay" của hệ thống.
- Liên hệ với các module liên quan.

---

### Section 2: Các bên liên quan & Vai trò

```markdown
## 2. Các bên liên quan (Stakeholders & Roles)

| Vai trò | Mô tả | Thao tác chính |
|---------|-------|----------------|
| [Role 1] | [Mô tả vai trò] | Xem, Tạo, Sửa, Xóa |
| [Role 2] | [Mô tả vai trò] | Chỉ Xem |
```

**Hướng dẫn:**
- Phân tích từ `@Permissions` decorators trong Controller.
- Phân tích từ `RolesAllowed` trong bảng `AppMenu`.
- Xác định ai có quyền gì trên module này.

---

### Section 3: Quy tắc Nghiệp vụ (Business Rules)

```markdown
## 3. Quy tắc Nghiệp vụ (Business Rules)

### 3.1. Quy tắc Xác thực Dữ liệu (Validation Rules)

| # | Quy tắc | Điều kiện | Thông báo lỗi |
|---|---------|-----------|----------------|
| BR-01 | [Mô tả quy tắc] | [Điều kiện kỹ thuật đã dịch] | [Message lỗi] |

### 3.2. Quy tắc Bảo mật & Phân quyền (Security Rules)

| # | Quy tắc | Mô tả |
|---|---------|-------|
| SR-01 | [Mô tả quy tắc] | [Chi tiết] |

### 3.3. Quy tắc Tự động hóa (Automation Rules)

| # | Quy tắc | Mô tả |
|---|---------|-------|
| AR-01 | [Mô tả quy tắc] | [Chi tiết] |
```

**Hướng dẫn:**
- **Validation Rules:** Trích xuất từ DTO decorators (`@IsNotEmpty`, `@IsUUID`, `@Length`),
  service checks (`if (!entity)`, `throw new ConflictException`).
- **Security Rules:** Trích xuất từ Guards, Interceptors, `@Permissions` decorators.
- **Automation Rules:** Trích xuất từ logic tự động (auto-generate SEQ, auto-assign Workflow,
  auto-calculate, CreatedAt/UpdatedAt columns).

---

### Section 4: Mô hình Dữ liệu Nghiệp vụ (Business Data Model)

```markdown
## 4. Mô hình Dữ liệu Nghiệp vụ (Business Data Model)

### 4.1. [Tên thực thể 1]
*Mục đích:* [Giải thích bằng ngôn ngữ BA]

| Thông tin | Kiểu | Bắt buộc | Mô tả nghiệp vụ |
|-----------|------|:---:|------------------|
| [Tên trường BA] | [Kiểu dữ liệu đơn giản] | ✅/❌ | [Ý nghĩa nghiệp vụ] |

### 4.2. Sơ đồ quan hệ (Entity Relationship Diagram)
\`\`\`mermaid
erDiagram
    ENTITY_A ||--o{ ENTITY_B : "có nhiều"
    ENTITY_B }o--|| ENTITY_C : "thuộc về"
\`\`\`
```

**Hướng dẫn:**
- Đọc `*.entity.ts` files để trích xuất cấu trúc bảng.
- Dịch tên cột sang tiếng Việt dễ hiểu.
- Dùng Mermaid ER Diagram để vẽ quan hệ giữa các bảng.
- Loại bỏ các cột kỹ thuật thuần túy (CreatedAt, UpdatedAt, DeletedAt) khỏi bảng chính,
  chỉ ghi chú "Hệ thống tự động ghi nhận thời gian tạo/cập nhật".

---

### Section 5: Danh sách Chức năng (Functional Catalog)

```markdown
## 5. Danh sách Chức năng (Functional Catalog)

| # | Chức năng | Phương thức | Đường dẫn API | Quyền yêu cầu | Mô tả |
|---|-----------|:-----------:|---------------|:--------------:|-------|
| F-01 | Xem danh sách | GET | /v1/[path] | Xem | [Mô tả] |
| F-02 | Tạo mới | POST | /v1/[path] | Thêm | [Mô tả] |
| F-03 | Cập nhật | PUT | /v1/[path]/:id | Sửa | [Mô tả] |
| F-04 | Xóa | DELETE | /v1/[path]/:id | Xóa | [Mô tả] |
```

**Hướng dẫn:**
- Đọc Controller files để liệt kê tất cả endpoints.
- Dịch HTTP Method sang hành động nghiệp vụ.
- Ghi chú quyền hạn cần thiết từ `@Permissions` decorators.

---

### Section 6: Quy trình Nghiệp vụ Chi tiết (Business Process)

```markdown
## 6. Quy trình Nghiệp vụ Chi tiết (Business Process Flows)

### 6.1. Quy trình [Tên quy trình]

**Tóm tắt:** [Mô tả ngắn gọn quy trình]

\`\`\`mermaid
sequenceDiagram
    actor User as Người dùng
    participant FE as Giao diện
    participant API as Hệ thống
    participant DB as Cơ sở dữ liệu

    User->>FE: [Hành động]
    FE->>API: [Request]
    API->>API: [Xử lý logic]
    API->>DB: [Truy vấn/Lưu trữ]
    DB-->>API: [Kết quả]
    API-->>FE: [Phản hồi]
    FE-->>User: [Hiển thị kết quả]
\`\`\`

**Các bước chi tiết:**

| Bước | Người thực hiện | Hành động | Điều kiện | Kết quả |
|------|----------------|-----------|-----------|---------|
| 1 | [Actor] | [Hành động] | [Điều kiện tiên quyết] | [Kết quả mong đợi] |
```

**Hướng dẫn:**
- Sử dụng GitNexus `process` resource để lấy execution flow.
- Dịch từng bước thành hành động nghiệp vụ dễ hiểu.
- Vẽ Mermaid Sequence Diagram cho mỗi quy trình chính.
- Liệt kê các trường hợp ngoại lệ (Exception cases).

---

### Section 7: Giao diện Người dùng (UI Specification)

```markdown
## 7. Giao diện Người dùng (UI Specification)

### 7.1. Màn hình Danh sách

| Cột | Nguồn dữ liệu | Sắp xếp | Lọc |
|-----|----------------|:---:|:---:|
| [Tên cột hiển thị] | [Trường dữ liệu] | ✅/❌ | ✅/❌ |

**Các nút chức năng:**
- 🟢 **Tạo mới**: [Mô tả hành vi]
- 🟡 **Sửa**: [Mô tả hành vi]
- 🔴 **Xóa**: [Mô tả hành vi — có xác nhận trước khi xóa]

### 7.2. Màn hình Tạo/Sửa (Form)

| Trường | Kiểu nhập | Bắt buộc | Ghi chú |
|--------|-----------|:---:|---------|
| [Tên trường] | [Text/Select/Date/Number] | ✅/❌ | [Validation] |
```

**Hướng dẫn:**
- Đọc Frontend `page.tsx` files để trích xuất cấu trúc giao diện.
- Xác định các cột hiển thị trong bảng danh sách.
- Xác định các trường nhập liệu trong form Tạo/Sửa.
- Ghi chú các nút hành động và phân quyền hiển thị của chúng.

---

### Section 8: Phụ lục & Tham chiếu

```markdown
## 8. Phụ lục (Appendix)

### 8.1. Tham chiếu mã nguồn

| Loại | Đường dẫn |
|------|-----------|
| Entity | `backend/src/entities/[path]` |
| Controller | `backend/src/modules/[path]` |
| Service | `backend/src/modules/[path]` |
| Frontend | `frontend/src/app/(modules)/[path]` |

### 8.2. Lịch sử thay đổi

| Ngày | Phiên bản | Nội dung thay đổi |
|------|-----------|-------------------|
| [yyyy-MM-dd] | v1.0 | Tạo mới từ source code (auto-generated) |
```

---

## Quality Checklist (Kiểm tra trước khi hoàn thành)

Trước khi xuất tài liệu cuối cùng, kiểm tra:

- [ ] Tất cả 8 sections đều có nội dung (không bỏ trống).
- [ ] Không còn thuật ngữ kỹ thuật thuần túy (TypeORM, NestJS, React...) trong phần mô tả nghiệp vụ.
- [ ] Mọi Entity đều có sơ đồ ER Diagram bằng Mermaid.
- [ ] Mọi quy trình chính đều có Sequence Diagram bằng Mermaid.
- [ ] Validation Rules được trích xuất đầy đủ từ DTO và Service.
- [ ] Phân quyền (Permissions) được liệt kê chính xác theo từng chức năng.
- [ ] Tài liệu viết bằng tiếng Việt, giọng văn BA chuyên nghiệp.
- [ ] File đầu ra nằm đúng vị trí: `InternalPaymentSystem/<Module>/BRD_<Module>.md`.

---

## Rules

- ✅ **READ SOURCE CODE FIRST** — Luôn đọc mã nguồn thực tế trước khi viết tài liệu.
- ✅ **GitNexus FIRST** — Ưu tiên dùng GitNexus `query`/`context`/`explain` để hiểu cấu trúc hệ thống trước khi đọc file thủ công.
- ✅ **APPEND ONLY** — Không ghi đè tài liệu nghiệp vụ đã có.
- ✅ **Vietnamese BA Language** — Toàn bộ tài liệu viết bằng tiếng Việt chuẩn nghiệp vụ.
- ✅ **Mermaid Diagrams** — Bắt buộc vẽ ER Diagram và Sequence Diagram.
- ❌ **KHÔNG viết code** — Skill này chỉ đọc code và viết tài liệu.
- ❌ **KHÔNG dùng thuật ngữ kỹ thuật** — Phải chuyển đổi tất cả sang ngôn ngữ BA.
- ❌ **KHÔNG bỏ qua bất kỳ section nào** — Đủ 8 sections bắt buộc.
