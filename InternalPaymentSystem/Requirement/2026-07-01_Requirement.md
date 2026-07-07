# Nhật ký Yêu cầu Nghiệp vụ - 2026-07-01 (Requirement Log)
*Dự án: Hệ thống Thanh toán Nội bộ (Internal Payment System)*
*Hội thoại bàn bạc về Module Approval (Cây phê duyệt & Người tham gia)*

---

## 1. Hiện trạng & Vấn đề (As-Is)
- **Giao diện hiện tại:** Màn hình cấu hình `Approval Trees` tại `approval/tree` đang sử dụng một trường Textarea nhập JSON thô để lưu cấu hình trường `Nodes` của bảng `ApprovalTree`. Chưa có giao diện kéo thả trực quan hay giao diện chọn danh sách người tham gia (danh sách người duyệt).
- **Phân giải người duyệt:** Logic trong `ApprovalRouterService` hiện tại mới chỉ giải quyết trường hợp node chỉ định trực tiếp `approverId` / `employeeId`. Chưa hỗ trợ phân giải động theo chức vụ duyệt (`ApprovalPosition`) kết hợp với phòng ban của người tạo tờ trình.

---

## 2. Giải pháp Đề xuất (To-Be)

### Mục 2.1: Cải tiến Giao diện Tree Builder (Frontend - UI/UX)
- Thay thế Textarea JSON thô bằng một giao diện danh sách các bước duyệt trực quan (Step-by-Step Approval Chain):
  - Người dùng có thể click nút **"Thêm bước duyệt"** (Add Approval Step).
  - Với mỗi bước, người dùng có thể chọn:
    - **Loại người duyệt (Type):** "Nhân viên cụ thể" (Specific Employee) hoặc "Chức vụ phê duyệt" (Approval Position).
    - **Đối tượng (Target):** Lấy dữ liệu từ Dropdown API (`/org/employees` hoặc `/org/departments/positions`).
    - **Hạn mức duyệt tối đa (Limit):** Hạn mức tiền tối đa mà bước này có thể duyệt (ví dụ: Trưởng phòng duyệt dưới 10 triệu, Giám đốc duyệt dưới 50 triệu). Nếu số tiền vượt hạn mức, quy trình tự động chuyển tiếp lên cấp tiếp theo.
  - Hỗ trợ sắp xếp thứ tự bước (Sortable list / Up-Down buttons).
  - Tự động convert danh sách bước này thành chuỗi JSON chuẩn lưu vào trường `Nodes`.

### Mục 2.2: Nâng cấp Core Backend (ApprovalRouterService)
- Cập nhật logic phân giải người duyệt động:
  - Nếu node cấu hình loại `EMPLOYEE`: Sử dụng trực tiếp `employeeId`.
  - Nếu node cấu hình loại `POSITION` (Chức vụ): Lấy phòng ban của người tạo chứng từ, tìm nhân viên thuộc phòng ban đó có chức vụ tương ứng (ví dụ: Trưởng phòng Marketing). Nếu không có nhân viên nào phù hợp, tự động tìm kiếm chức vụ đó ở phòng ban cấp cha hoặc fallback về người quản lý trực tiếp.
  - Giải quyết bài toán hạn mức tiền (`Limit`) của từng bước duyệt trong cây để tự động chuyển tiếp/bỏ qua các bước không đủ thẩm quyền duyệt.

---

### Mục 2.3: Đối chiếu Thiết kế gốc & Chuẩn hóa Cấu trúc Dữ liệu (Nodes JSON)
- **Đối chiếu tài liệu gốc:** 
  - Tài liệu `MasterData_Requirement.md` và `MasterData_System.md` trước đó đề cập đến cấu trúc gồm bảng đầu mục `ApprovalTree` (Header) và bảng chi tiết `ApprovalDetail` (Dòng chi tiết bậc duyệt chứa: `Priority`, `Limit`, `ApprovalType`, `ApproverID` / `PositionID`).
  - Trong source code thực tế hiện tại, để tăng tính linh hoạt và dễ dàng lưu trữ biểu diễn dạng đồ thị (graph) kéo thả sau này, hệ thống đã gom cụm dữ liệu chi tiết này trực tiếp vào cột `Nodes` (kiểu dữ liệu JSON) của bảng `ApprovalTree` thay vì tạo bảng DB trung gian `ApprovalDetail`.
- **Chuẩn hóa cấu trúc phần tử trong `Nodes` JSON:**
  Để đáp ứng đầy đủ yêu cầu nghiệp vụ của `ApprovalDetail` mà vẫn giữ nguyên cột `Nodes` JSON tiện lợi, chúng ta thống nhất chuẩn hóa mảng JSON `Nodes` như sau:
  ```json
  [
    {
      "priority": 1, // Thứ tự cấp duyệt (1, 2, 3...)
      "limit": 10000000.00, // Hạn mức duyệt tối đa của cấp này
      "approvalType": "ANY", // "ANY" (1 người duyệt là được) hoặc "ALL" (tất cả cùng duyệt)
      "approverType": "EMPLOYEE", // "EMPLOYEE" hoặc "POSITION"
      "targetId": "uuid-nhan-vien-hoac-chuc-vu", // ID tương ứng của Employee hoặc ApprovalPosition
      "targetName": "Tên hiển thị trên UI" // Ví dụ: "Nguyễn Văn A" hoặc "Trưởng phòng"
    }
  ]
  ```
- **Quy tắc duyệt (Routing Rules) bổ sung:**
  - Định tuyến sẽ sắp xếp và duyệt tuần tự theo `priority` tăng dần.
  - Khi tổng tiền chứng từ (`TotalAmount`) vượt quá `limit` của cấp hiện tại, hoặc cấp hiện tại duyệt thành công, hệ thống sẽ tự động chuyển tiếp lên cấp có `priority` cao hơn tiếp theo.

---

## 3. Phân tích Tối ưu hóa — Góc nhìn BA & DBA

### Mục 3.1: Phân tích Hiện trạng Kiến trúc (DBA)

**Thiết kế gốc (Tài liệu `MasterData_Databaseschema.md`):**
```
┌─ ApprovalTree (Header) ─┐        ┌─ ApprovalDetail (Rows) ─────────────────────┐
│ ID, Code, Name           │ 1 ← N │ ID, ApprovalID(FK), Priority, Limit,         │
└──────────────────────────┘        │ ApprovalType, ApproverID, PositionID,        │
                                    │ BeginDate, EndDate                           │
                                    └──────────────────────────────────────────────┘
```
- **Ưu:** Có Index chuyên biệt `IX_ApprovalDetail_Lookup (ApprovalID, Priority, Limit)` → Query người duyệt cực nhanh.
- **Ưu:** FK Constraint đảm bảo toàn vẹn dữ liệu (ApproverID → Employee, PositionID → ApprovalPosition).
- **Nhược:** Thêm/sửa bậc duyệt cần 2 lần roundtrip DB (Header + Detail).

**Thiết kế hiện tại (Source code):**
```
┌─ ApprovalTree ────────────────────────────────┐
│ ID, TreeName, Nodes (JSON), Active            │
└───────────────────────────────────────────────┘
```
- **Ưu:** Đơn giản, 1 bảng duy nhất, linh hoạt thêm trường vào JSON không cần migration.
- **Nhược:** Không có FK Constraint → Nếu Employee bị xóa, JSON vẫn giữ `targetId` chết (Orphan Reference).
- **Nhược:** Không thể đánh Index trên Priority/Limit bên trong JSON → Truy vấn phức tạp khi Nodes lớn.
- **Nhược:** Không có Effective Dating (BeginDate/EndDate) cho từng bậc duyệt.

### Mục 3.2: Đánh giá 3 Phương án Kiến trúc

#### Phương án A: Giữ nguyên JSON-Only (Cải tiến nhẹ)
- Chuẩn hóa cấu trúc JSON Nodes (như Mục 2.3).
- Thêm cột `Version` (int) vào `ApprovalTree` để kiểm soát phiên bản.
- **Ưu:** Không đổi schema, deploy nhanh.
- **Nhược:** Vẫn mắc mọi nhược điểm cốt lõi (Orphan Reference, No Index, No FK).
- **Đánh giá DBA:** ⚠️ Phù hợp giai đoạn MVP, nhưng **tích lũy nợ kỹ thuật (Technical Debt)** khi scale.

#### Phương án B: Full Relational — Tạo bảng `ApprovalDetail` vật lý
- Tuân thủ đúng tài liệu `MasterData_Databaseschema.md`.
- Xóa cột `Nodes` JSON, tạo entity `ApprovalDetail` với FK → Employee, FK → ApprovalPosition.
- **Ưu:** Toàn vẹn dữ liệu tuyệt đối, Index mạnh, Query trực tiếp bằng SQL.
- **Nhược:** Mất linh hoạt JSON (mở rộng trường mới cần migration). UI cần nhiều API roundtrip hơn.
- **Đánh giá DBA:** ✅ Chuẩn mực nhất, nhưng cứng nhắc.

#### Phương án C: Hybrid — JSON cho UI + Bảng `ApprovalDetail` cho Engine (⭐ ĐỀ XUẤT)
- **GIỮ NGUYÊN** cột `Nodes` JSON trong `ApprovalTree` → Phục vụ frontend render/kéo thả.
- **TẠO THÊM** bảng `ApprovalDetail` vật lý (FK → Employee, FK → ApprovalPosition) → Phục vụ Workflow Engine truy vấn.
- Khi Admin bấm **Lưu** trên UI:
  1. Frontend gửi mảng `Nodes` JSON lên Backend.
  2. Backend lưu JSON vào cột `Nodes` (giữ cho UI).
  3. Backend **đồng thời** sync (xóa cũ + insert mới) vào bảng `ApprovalDetail` trong cùng transaction.
- **ApprovalRouterService** chỉ query từ bảng `ApprovalDetail` (có Index, có FK, nhanh và an toàn).
- **Ưu:** Best of Both Worlds — Linh hoạt JSON cho UI + Chính xác Relational cho Engine.
- **Nhược:** Cần đồng bộ 2 nguồn (nhưng xảy ra tại 1 điểm duy nhất: API Lưu cây).
- **Đánh giá DBA:** ⭐ **TỐI ƯU NHẤT** cho hệ thống thanh toán cần kiểm toán chặt.

### Mục 3.3: Tính năng Tối ưu bổ sung (BA)

#### 3.3.1. Versioning & Snapshot (Chống "Moving Target")
- **Vấn đề:** Nếu Admin sửa Cây phê duyệt khi có tờ trình đang chạy dở, tờ trình đó sẽ chạy theo cấu hình mới → Sai nghiệp vụ.
- **Giải pháp:** 
  - Thêm cột `Version` (int, auto-increment khi lưu) vào `ApprovalTree`.
  - Khi tờ trình được Submit (từ DRAFT → PENDING), hệ thống **snapshot** `ApprovalTreeID` + `Version` vào bản ghi Transaction.
  - Luồng duyệt LUÔN đọc từ version đã snapshot, không ảnh hưởng bởi thay đổi sau này.

#### 3.3.2. Skip Logic thông minh (Amount-based)
- **Vấn đề:** Tờ trình 5 triệu phải chạy qua 3 cấp duyệt (Trưởng nhóm → Trưởng phòng → Giám đốc) là lãng phí.
- **Giải pháp:**
  - Với mỗi cấp, nếu `TotalAmount <= limit` của cấp đó → Cấp đó **có quyền duyệt chốt** (Final Approver). Không cần leo lên cấp cao hơn.
  - Ví dụ: Trưởng nhóm có Limit 10 triệu. Tờ trình 5 triệu → Trưởng nhóm duyệt xong là kết thúc. Tờ trình 15 triệu → Trưởng nhóm duyệt xong, tự động leo lên Trưởng phòng.

#### 3.3.3. Escalation Rule (Tự động leo cấp khi quá hạn)
- **Vấn đề:** Người duyệt đi vắng nhưng không tạo ủy quyền → Tờ trình bị "treo".
- **Giải pháp:**
  - Thêm trường `MaxWaitHours` (int, nullable) vào `ApprovalDetail` / Nodes JSON.
  - Nếu sau X giờ mà cấp hiện tại chưa duyệt → Hệ thống tự động gửi Notification nhắc nhở.
  - Nếu sau 2X giờ → Tự động escalate (leo) lên cấp tiếp theo.
  - Cấu hình mặc định toàn hệ thống qua `SystemConfig`.

#### 3.3.4. Template Trees (Cây mẫu tái sử dụng)
- **Vấn đề:** Nhiều phòng ban có cấu trúc phê duyệt giống nhau. Admin phải tạo từ đầu cho mỗi phòng.
- **Giải pháp:**
  - Thêm cột `IsTemplate` (boolean, default false) vào `ApprovalTree`.
  - Admin tạo 1 "Cây mẫu" (VD: "Mẫu duyệt 3 cấp chuẩn"), sau đó Clone ra cho từng phòng ban/ngân sách.
  - Sau khi Clone, mỗi cây có thể tùy chỉnh riêng (Override người duyệt cụ thể cho phòng ban đó).

---

## 4. Đặc tả Chi tiết từ Stakeholder (Phiên họp 14:40 01/07/2026)

### Mục 4.1: Cấu trúc Cây Phê duyệt — Ví dụ Thực tế

| Priority | User | Limit |
|----------|------|-------|
| 10 | Nguyễn Văn A | 0 |
| 20 | Trần Văn B | 0 |
| 30 | Trương Anh T | 20,000,000 |
| 40 | Nguyễn PD | 0 |

**Quy tắc Priority:**
- Priority sắp xếp từ nhỏ đến lớn, **bước nhảy mặc định +10** (10, 20, 30, 40...).
- Mục đích bước nhảy +10: Cho phép **chen ngang** người duyệt mới vào giữa mà không cần đánh lại số toàn bộ (VD: chèn Priority 15 giữa 10 và 20).
- BA/DBA có thể tối ưu thêm bằng cách dùng bước nhảy +100 hoặc +1000 tùy quy mô cây. Hệ thống có thể cung cấp nút **"Đánh lại số thứ tự" (Reindex)** để tự động sắp xếp lại Priority khi khoảng cách bị hẹp.

### Mục 4.2: 4 Loại Phê duyệt (ApprovalType) — Định nghĩa Chính thức

#### 4.2.1. `ANY` — Bất kỳ 1 người
- Bất cứ **1 người nào** trong danh sách phê duyệt → Thông qua Approval.
- Use case: Nhiều người có quyền duyệt cùng cấp (VD: 3 Phó giám đốc, 1 người duyệt là đủ).

#### 4.2.2. `ALL` — Tất cả phải duyệt
- **Tất cả** người trong danh sách phải phê duyệt → Mới thông qua Approval.
- Use case: Quyết định quan trọng cần đồng thuận (VD: Cả CEO + CFO + COO đều phải ký).

#### 4.2.3. `VOTE` — Biểu quyết theo ngưỡng
- Dựa vào thiết lập **số người duyệt tối thiểu** trên tổng số người được phê duyệt.
- Ví dụ: Cấu hình "3/5" → 3 trong 5 người duyệt là cho qua Approval.
- Cần bổ sung trường `VoteThreshold` (int) vào cấu hình cây để lưu ngưỡng biểu quyết.

#### 4.2.4. `ORG` — Chạy theo Cây phân cấp (⭐ Luồng chính)
- Chạy theo cây phê duyệt dựa trên **Priority** (thứ tự) và **Limit** (hạn mức) để xác định điểm thông qua.
- Đây là luồng phê duyệt **chính** trong hệ thống thanh toán nội bộ.

**Quy tắc chạy Approval theo `ORG`:**

**Rule 1 — Không có Limit (tất cả Limit = 0):**
- Chạy tuần tự từ Priority nhỏ nhất đến lớn nhất.
- Tất cả các cấp đều phải duyệt (tương tự ALL nhưng theo thứ tự).

**Rule 2 — Có Limit (ít nhất 1 dòng có Limit > 0):**
- Chạy tuần tự từ Priority nhỏ đến lớn.
- Tại mỗi cấp, nếu dòng đó có `Limit > 0`:
  - So sánh `Limit` với `TransactionAmount` (số tiền cần phê duyệt).
  - Nếu `TransactionAmount <= Limit` → **Thông qua phê duyệt tại cấp này** (dừng, không leo tiếp).
  - Nếu `TransactionAmount > Limit` → Cấp này vẫn phải duyệt, nhưng **chưa chốt được**, tiếp tục chạy lên Priority kế tiếp.
- Nếu dòng đó có `Limit = 0` → Cấp này duyệt bình thường (không check hạn mức), chuyển tiếp lên cấp tiếp theo.

**Ví dụ minh họa với bảng trên:**

| Kịch bản | TransactionAmount | Luồng chạy |
|---|---|---|
| Tờ trình 15 triệu | 15,000,000 | A(P10, L=0, duyệt→tiếp) → B(P20, L=0, duyệt→tiếp) → **T(P30, L=20M, 15M≤20M → ✅ CHỐT)** |
| Tờ trình 25 triệu | 25,000,000 | A(P10, duyệt→tiếp) → B(P20, duyệt→tiếp) → T(P30, L=20M, 25M>20M → tiếp) → **PD(P40, L=0, cấp cuối → ✅ CHỐT)** |
| Tờ trình 5 triệu (không có Limit nào) | 5,000,000 | Nếu tất cả L=0: A → B → T → **PD (cấp cuối → ✅ CHỐT)** |

### Mục 4.3: Phản hồi & Chỉnh sửa Tính năng Tối ưu

#### 4.3.1. Versioning & Snapshot (Cập nhật theo phản hồi Stakeholder)
- ✅ **Giữ nguyên**: Khi Submit tờ trình, snapshot version cây phê duyệt vào Transaction.
- ⭐ **Bổ sung mới**: Thêm chức năng **"Áp thay đổi cho toàn bộ giao dịch hiện tại đang chạy"** (Apply to Running Transactions).
  - Khi Admin sửa cây phê duyệt, hệ thống hiển thị:
    1. Lưu chỉ cho giao dịch mới (mặc định).
    2. **Áp dụng cho tất cả giao dịch đang chạy** (Admin phải xác nhận rõ ràng).
  - Nếu chọn option 2: Backend quét tất cả Transaction có `ApprovalTreeID = treeId` và `StatusCode IN ('PENDING', 'AWAITING_APPROVAL')`, cập nhật snapshot version mới.
  - **Cảnh báo rủi ro** cho Admin trước khi áp dụng (hiển thị số lượng giao dịch bị ảnh hưởng).

#### 4.3.2. Skip Logic (Xác nhận đã bao gồm trong ORG)
- ✅ **Đã bao gồm** trong Rule 2 của ApprovalType `ORG` (so sánh Limit). Không cần tách riêng thành tính năng nữa.

#### 4.3.3. Escalation Rule (Cập nhật theo phản hồi Stakeholder)
- ✅ **Giữ nguyên**: Tự động nhắc nhở khi quá hạn.
- ⭐ **Chỉnh sửa**:
  - **Thông báo nhắc nhở**: Cho phép thiết lập thời gian gửi lại thông báo (qua **Notification** và/hoặc **Email**). Cấu hình khoảng lặp gửi (VD: mỗi 4 giờ gửi nhắc 1 lần).
  - **Tự động leo cấp**: Sau X giờ (cấu hình được) → Tự động leo lên cấp tiếp theo.
  - **Cấp cuối cùng (Final Level)**: Nếu đang ở cấp cuối cùng (Priority cao nhất) → **KHÔNG leo cấp nữa**, chỉ tiếp tục gửi thông báo nhắc nhở định kỳ (Hold tại cấp cuối).

#### 4.3.4. Template Trees / ORG Sample (Cập nhật theo phản hồi Stakeholder)
- ⭐ **Chỉnh sửa theo gợi ý Stakeholder**: Thay vì tạo Template Trees thủ công, hệ thống tự động tạo **ORG Sample** từ bảng `ApprovalPosition`.
  - Bảng `ApprovalPosition` đã có sẵn: `PositionCode`, `PositionName`, `DefaultPriority`, `DefaultLimit`.
  - Khi Admin tạo cây mới, hệ thống cung cấp nút **"Tạo từ Mẫu vị trí" (Generate from Positions)**:
    1. Lấy tất cả `ApprovalPosition` đang Active, sắp xếp theo `DefaultPriority`.
    2. Tự động sinh danh sách bậc duyệt với Priority = DefaultPriority × 10, Limit = DefaultLimit.
    3. Admin chỉ cần **gán người cụ thể** (Employee) vào từng vị trí cho phòng ban tương ứng.
  - Ngoài ra, vẫn hỗ trợ Clone từ cây đã tồn tại (giữ tính năng IsTemplate cũ).

---

## 5. Phản hồi và Điều chỉnh sau Triển khai (Phiên họp 17:30 01/07/2026)

### Mục 5.1: Khắc phục lỗi Xóa hàng loạt (Bulk Delete)
- **Vấn đề:** Khi chọn nhiều dòng trên giao diện danh sách cây phê duyệt và bấm **"Xóa đã chọn"**, hệ thống báo lỗi **"Xóa hàng loạt thất bại"**. Nguyên nhân do Backend chưa cung cấp API endpoint `POST /approval/trees/bulk-delete`.
- **Giải pháp:**
  - Thêm endpoint `POST /approval/trees/bulk-delete` vào Backend.
  - Xử lý xóa đồng thời dữ liệu trong bảng `ApprovalDetail` và soft delete trong bảng `ApprovalTree` cho tất cả các ID được gửi lên trong một transaction.

### Mục 5.2: Khởi tạo Cây phê duyệt theo Position (Chức vụ)
- **Vấn đề:** Người dùng phản hồi **"chưa thấy chỗ tạo mẫu cây phê duyệt theo position"**.
- **Giải thích & Tối ưu:**
  - Hiện tại, tính năng này nằm trong nút **"Tạo mẫu từ Chức vụ"** bên trong Modal **"Tạo mới Cây Phê duyệt"** (nút này chỉ xuất hiện khi click "+ Tạo Cây duyệt" hoặc "Thiết kế cây").
  - Để tăng tính dễ dùng (discoverability):
    1. Bổ sung thêm nút **"Tạo Cây mẫu từ Chức vụ"** (Quick Generate from Positions) trực tiếp trên thanh công cụ chính (phía ngoài danh sách) cạnh nút "+ Tạo Cây duyệt".
    2. Khi người dùng click nút này ở ngoài, hệ thống sẽ tự động tạo một cây phê duyệt mới có tên mặc định dạng `"Cây phê duyệt mẫu theo Chức vụ [Timestamp]"` chứa sẵn các bậc duyệt tương ứng từ `ApprovalPosition` và lưu vào DB luôn, sau đó refresh danh sách để người dùng thấy ngay và chỉ việc click "Thiết kế cây" để chỉnh sửa.

---

## 6. Làm rõ luồng Thiết kế & Áp dụng Cây mẫu (Template Tree) (Phiên họp 17:45 01/07/2026)

### Mục 6.1: Khái niệm Cây mẫu (Template Tree)
- Cây mẫu (`IsTemplate = true`) là cây chỉ định cấu trúc luồng duyệt dựa trên Chức vụ (Position) và Hạn mức (Limit) (ví dụ: Trưởng phòng duyệt dưới 2 triệu, Giám đốc duyệt dưới 20 triệu) mà **chưa gán nhân viên cụ thể** (để trống thông tin nhân viên).

### Mục 6.2: Quy trình "Áp dụng Mẫu" (Apply Template) sang Cây phê duyệt cụ thể
1. Admin tạo một cây duyệt mới (ví dụ: "Cây phê duyệt phòng IT").
2. Trên màn hình Thiết kế cây duyệt, hệ thống cung cấp nút **"Áp dụng từ Cây mẫu"** (Apply from Template Tree).
3. Khi click nút này, hệ thống hiển thị danh sách các cây phê duyệt đang được đánh dấu là Cây mẫu (`IsTemplate = true`).
4. Khi Admin chọn một Cây mẫu, hệ thống sẽ:
   - Sao chép toàn bộ danh sách các bước duyệt (Priority, Limit, PositionID, targetId là PositionID, targetName là tên chức vụ) từ Cây mẫu vào Cây hiện tại.
   - **BẮT BUỘC:** Chuyển đổi `approverType` của các bước này sang dạng `EMPLOYEE` nhưng để trống thông tin nhân viên (`targetId = null`, `targetName = ""`) để Admin bắt buộc phải chọn nhân viên cụ thể (ví dụ: gán Nguyễn Văn A làm Trưởng phòng IT, Trần Văn B làm Giám đốc IT cho cây này).
5. Cho phép Admin hoàn thành gán người và bấm Lưu.

---

## 7. Thảo luận Làm rõ mong muốn thiết kế Cây mẫu của người dùng (17:50 01/07/2026)

### Các câu hỏi làm rõ:
1. **Giao diện/Nơi quản lý Template:**
   - Anh muốn quản lý danh sách Template ở một màn hình/menu riêng biệt (ví dụ: `Master Data` -> `Approval Templates`) hoàn toàn độc lập với danh sách `Approval Trees` hiện tại? 
   - Hay anh muốn Template vẫn nằm chung trong danh sách `Approval Trees` nhưng có bộ lọc hoặc tab riêng biệt?
2. **Quy trình Áp dụng (Apply):**
   - Khi áp dụng một Template sang một Cây phê duyệt thực tế, anh muốn thao tác từ đâu?
     - *Phương án A:* Click nút **"Tạo Cây phê duyệt từ Template"** trực tiếp trên danh sách. Lúc này hệ thống hiện Popup chọn Template, nhập Tên cây (ví dụ: `Cây phê duyệt phòng IT`), rồi tự động tạo ra Cây mới với các bước trống nhân viên để người dùng sửa.
     - *Phương án B:* Người dùng tự bấm nút **"Tạo Cây duyệt"** -> Mở Modal thiết kế lên -> Chọn template trong modal -> Hệ thống đổ cấu trúc bước (trống nhân viên) vào form để điền và Lưu.
3. **Cấu trúc bước của Template:**
   - Khi tạo một Template, các bước duyệt chỉ chứa **Chức vụ (Position)** và **Hạn mức (Limit)**.
   - Khi áp sang Approval Tree thực tế, anh muốn:
     - Giữ nguyên loại bước là `POSITION` nhưng bổ sung thêm cột chọn `Nhân viên cụ thể` (nếu gán)?
     - Hay chuyển hẳn loại bước sang `EMPLOYEE` và bắt buộc chọn nhân viên?

---

## 8. Hợp nhất cấu hình Bậc duyệt: Chức vụ & Nhân sự song song (18:25 01/07/2026)

### Thống nhất thiết kế mới cho thiết lập bậc duyệt:
1. **Loại bỏ toggle "Loại đối tượng" (Nhân viên / Chức vụ).**
2. **Thiết kế dạng hàng hợp nhất:** Mỗi bậc duyệt trên giao diện sẽ hiển thị song song cả hai cột:
   - **Chức vụ (Position):** Dropdown select các Chức vụ hoạt động. Đây là trường thông tin bắt buộc đối với mỗi bậc duyệt.
   - **Nhân sự (Employee):** Dropdown select nhân viên cụ thể. Trường này có thể để trống.
3. **Cách thức hoạt động:**
   - **Với Cây mẫu (Template Tree):** Admin chỉ chọn **Chức vụ** và để trống **Nhân sự**.
   - **Với Cây thực tế (Approval Tree):** 
     - Khi tạo mới hoặc áp dụng từ Template: Hệ thống sẽ load sẵn danh sách các Chức vụ (và Hạn mức, Thời hạn) tương ứng và **để trống phần Nhân sự**.
     - Admin sẽ chọn nhân viên cụ thể cho từng vị trí chức vụ đó rồi bấm Lưu.
   - **Định tuyến (Runtime Routing):**
     - Nếu bước duyệt có chọn **Nhân sự**: Workflow Engine sẽ chỉ định trực tiếp nhân sự đó duyệt.
     - Nếu bước duyệt để trống **Nhân sự**: Workflow Engine sẽ tự động phân giải động nhân viên giữ **Chức vụ** đó theo phòng ban của người tạo tờ trình (Parent fallback).

---

## 9. Tách biệt màn hình Quản lý Cây phê duyệt và Mẫu phê duyệt (18:30 01/07/2026)

### Thống nhất nghiệp vụ phân tách:
1. **Phía Database:** Vẫn dùng chung bảng `ApprovalTree` (phân biệt qua cột `IsTemplate`) và bảng chi tiết `ApprovalDetail`.
2. **Phía Frontend — Phân tách 2 màn hình riêng biệt:**
   - **Màn hình "Mẫu phê duyệt (Approval Templates)" (Đường dẫn `/approval/template`):**
     - Chỉ hiển thị và quản lý các bản ghi có `IsTemplate = true`.
     - Ẩn Switch "Cây mẫu" (mặc định luôn bật).
     - Trong Step-by-step Builder của màn hình này: **Chỉ hiển thị cột Chức vụ (Position)**, ẩn hoàn toàn cột chọn Nhân sự (Employee).
     - Hỗ trợ nút "Tạo mẫu từ Chức vụ" bên trong modal thiết kế để sinh nhanh các bước từ vị trí.
   - **Màn hình "Cây phê duyệt (Approval Trees)" (Đường dẫn `/approval/tree`):**
     - Chỉ hiển thị và quản lý các bản ghi có `IsTemplate = false`.
     - Ẩn Switch "Cây mẫu" (mặc định luôn tắt).
     - Loại bỏ nút "Tạo mẫu từ Chức vụ" ngoài danh sách và trong modal.
     - Trong Step-by-step Builder của màn hình này: **Hiển thị song song cả cột Chức vụ (bắt buộc) và Nhân sự (có thể để trống)**.
     - Hỗ trợ Select dropdown "Áp dụng từ Cây mẫu" để load cấu trúc bước từ Template lên, để trống ô chọn Nhân sự để gán thủ công.
3. **Menu Sidebar:** Bổ sung submenu **"Mẫu phê duyệt (Templates)"** vào danh mục `Approval Flow` bên sidebar (nằm giữa inbox và approval trees).

---

## 10. Phác thảo Lộ trình Tích hợp — Trao đổi BA & DBA (Phiên họp 19:27 01/07/2026)

### Mục 10.1: Tổng kết Hiện trạng Hệ thống (Đã xây dựng xong)

#### A. Module ĐÃ HOÀN THÀNH (Code + Chạy được):

| # | Module | Trạng thái | Ghi chú |
|---|--------|-----------|---------|
| 0 | **Core System** | ✅ DONE | JWT Auth, RBAC, Notification, Audit Log, SystemConfig, SeedService |
| 1 | **Master Data — Org** | ✅ DONE | Department, Employee (sync User), ApprovalPosition CRUD mới |
| 1b | **Master Data — Approval Tree v2** | ✅ DONE | Hybrid JSON+Relational, 4 loại ApprovalType (ORG/ANY/ALL/VOTE), Template/Tree tách biệt, Versioning, Clone, Reindex |
| 1c | **Master Data — Expense & Product** | ✅ DONE | 3-level Category Tree, Unit, ProductUnit |
| 1.5 | **Excel Import/Export** | ✅ DONE | Template download, Import parse, Export data |
| 2 | **Budget** | ✅ DONE | Budget, Period, BudgetPeriod (ma trận 4 rổ tiền), BudgetTransaction sổ cái, holdFund/commitFund/cancelFund/adjustFund (pessimistic lock), BudgetOwner, BudgetDepartment ACL, BudgetTransfer, BudgetChange, ReconciliationJob, OverBudgetPolicy |
| 3 | **Transaction** | ✅ DONE | TransactionNode (thin), TransactionType, TransactionLink DAG, SEQ Generator |
| 4 | **Workflow Engine** | ✅ DONE | State Machine, Conditions (AND/OR), Validators, Post-Functions (Script Sandbox + 4 Built-in Budget executors), WorkflowDesigner (ReactFlow), ScriptRegistry (Monaco), StatusCategory, ApprovalRouter (Priority/Limit/Delegation), EscalationService (CronJob), WorkflowHistory (immutable snapshot) |
| 5 | **Request** | ✅ DONE | Tạo Tờ trình (Atomic), Submit (Hold Budget qua Post-Function), RequestDetail, RequestTemplate, Approval Timeline |
| 6 | **Advance & Payment** | ✅ DONE | Tạm ứng, Thanh toán, Hoàn ứng, Clearance Algorithm, Dual panel, Debt Warning |

#### B. Sơ đồ Liên kết Hiện tại giữa các Module:

```
Employee ─── Department ─── BudgetOwner ─── Budget ─── BudgetPeriod
   │              │                                         │
   │              └── BudgetDepartment (ACL) ─── BudgetPeriod
   │
   └─── ApprovalPosition ─── ApprovalDetail ─── ApprovalTree
                                                     │
   Request ─── TransactionNode ─── Workflow ─── ApprovalRouter
   │                  │                              │
   └── BudgetPeriod   └── WorkflowHistory      resolveTargetId()
                      │                         (Employee by Position
   Advance ──────────┘                           + Department fallback)
   Payment ──────────┘
```

#### C. Các Điểm Tích hợp Đã Hoạt Động:
1. ✅ **Workflow → Budget**: 4 Post-Function executors (BUDGET_HOLD, BUDGET_COMMIT, BUDGET_CANCEL, BUDGET_ADJUST) được gọi tự động qua `WorkflowExecutorFactory`.
2. ✅ **Workflow → Approval**: `ApprovalRouterService.findNextApprover()` query từ bảng `ApprovalDetail` (relational), hỗ trợ ORG routing (Priority+Limit).
3. ✅ **Approval → Org**: `resolveTargetId()` hỗ trợ phân giải EMPLOYEE (trực tiếp) hoặc POSITION (tìm Employee theo PositionID + DepartmentID, fallback phòng ban cha).
4. ✅ **Request/Advance/Payment → Transaction**: Tất cả chứng từ tạo TransactionNode, trạng thái quản lý tập trung.
5. ✅ **Request → Budget**: Khi Submit, Post-Function BUDGET_HOLD giữ tiền trong BudgetPeriod.
6. ✅ **EscalationService**: CronJob nhắc nhở + leo cấp tự động khi quá hạn.

---

### Mục 10.2: Các Khe Hổng & Nội dung CHƯA Hoàn thiện (Gap Analysis)

Dựa trên đối chiếu giữa `Master_Requirement.md` (71 FR) và source code hiện tại, BA & DBA xác định các khe hổng sau:

#### 🔴 GAP 1: Approval Router chưa kết nối sâu với Budget
- **Vấn đề**: Khi Submit tờ trình, hệ thống hold ngân sách và route người duyệt. Tuy nhiên:
  - Chưa kiểm tra **BudgetDepartment ACL** (phòng ban có quyền sử dụng ngân sách) tại thời điểm Approve.
  - Chưa liên kết `ApprovalTree` với `BudgetOwner` (Cây duyệt nào phục vụ ngân sách nào).
  - Bảng `BudgetOwner` có cột `ApprovalTreeID` nhưng chưa được sử dụng trong `ApprovalRouterService`.

#### 🔴 GAP 2: ApprovalTree chưa gắn tự động theo Ngân sách / Phòng ban
- **Vấn đề**: Hiện tại khi tạo Request, người dùng phải **tự chọn** ApprovalTree. Tuy nhiên theo tài liệu:
  - Mỗi `BudgetOwner` đã có cột `ApprovalTreeID` → Nên tự động gán cây duyệt khi chọn BudgetPeriod.
  - Nếu `BudgetOwner` không có cây duyệt riêng → Fallback về cây mặc định theo Department.

#### 🔴 GAP 3: Chưa có ExpenseTransaction (Sổ cái Chi phí OLAP)
- **Yêu cầu**: FR-BDG-11 — `ExpenseTransaction` cho báo cáo P&L.
- **Hiện tại**: Chỉ có `BudgetTransaction` (OLTP). Chưa có sổ cái chi phí thực tế.
- **Tác động**: Chưa tách rõ Hold/Commit/Cancel (vận hành) vs. Chi phí ghi nhận (Kế toán).

#### 🟡 GAP 4: Chưa hoàn thiện Force Close (FR-REQ-04)
- **Yêu cầu**: Đóng Tờ trình bất thường → Hoàn tiền Budget dư (Cancel Budget).
- **Hiện tại**: Chưa có logic `BUDGET_CANCEL` khi Force Close tờ trình.

#### 🟡 GAP 5: Chưa có Accounting Dispatcher (FR-PAY-07)
- **Yêu cầu**: Phân công tự động kế toán viên xử lý phiếu thanh toán.
- **Hiện tại**: Backend có hàm stub `dispatchToAccountant()` nhưng chưa triển khai.

#### 🟡 GAP 6: Chưa đồng bộ Position vào Employee
- **Vấn đề**: Bảng `Employee` có cột `PositionID` (FK → ApprovalPosition), nhưng:
  - Chưa có UI để gán Position cho Employee trên màn hình quản lý Employee.
  - Chưa có filter Employee theo Position.
  - Điều này ảnh hưởng trực tiếp đến `resolveTargetId()` của ApprovalRouter (POSITION mode).

#### 🟢 GAP 7: Chưa có TransactionLink Graph UI (FR-TXN-06)
- **Yêu cầu**: Sơ đồ dòng tiền hiển thị quan hệ giữa Request → Advance → Payment.
- **Hiện tại**: Backend đã có bảng `TransactionLink`, nhưng Frontend chưa có trang hiển thị Graph.

#### 🟢 GAP 8: Chưa có Unified Search (FR-TXN-07)
- **Yêu cầu**: Full-text search bar trên Header tìm kiếm xuyên suốt chứng từ.
- **Hiện tại**: Mỗi trang có filter riêng, chưa có Global Search.

---

### Mục 10.3: Phác thảo Lộ trình Version 3.0.0 (Đề xuất BA & DBA)

Dựa trên Gap Analysis, BA & DBA đề xuất sắp xếp thứ tự ưu tiên và phân nhóm công việc tiếp theo:

#### 🎯 Giai đoạn 1: Khớp nối Approval + Budget + Org (P0 — Ưu tiên cao nhất)
> **Mục tiêu:** Hoàn thiện luồng duyệt tự động end-to-end, không cần chọn tay.

| # | Hạng mục | Mô tả | Vai trò |
|---|----------|-------|---------|
| 1.1 | **Gán Position cho Employee** | Thêm dropdown chọn Position trên form Employee. Filter Employee theo Position. | FE + BE |
| 1.2 | **Auto-select ApprovalTree từ BudgetOwner** | Khi chọn BudgetPeriod trên Request, tự động lấy `ApprovalTreeID` từ `BudgetOwner`. Nếu không có → fallback theo Department. | BE (RequestService) |
| 1.3 | **Kích hoạt BudgetOwner.ApprovalTreeID** | UI quản lý BudgetOwner cho phép gán Cây phê duyệt cho từng Ngân sách. | FE + BE |
| 1.4 | **Kiểm tra BudgetDepartment ACL trong Router** | Validate quyền sử dụng ngân sách trong luồng Approve/Reject. | BE (Workflow Validator) |

#### 🎯 Giai đoạn 2: Sổ cái Chi phí & Force Close (P1)
> **Mục tiêu:** Ghi nhận chi phí kế toán, xử lý hủy tờ trình.

| # | Hạng mục | Mô tả | Vai trò |
|---|----------|-------|---------|
| 2.1 | **ExpenseTransaction Entity** | Tạo bảng sổ cái chi phí (OLAP), tách riêng khỏi BudgetTransaction (OLTP). | DBA + BE |
| 2.2 | **EXPENSE_RECORD Post-Function** | Executor mới ghi ExpenseTransaction khi Payment được duyệt. | BE (Workflow Executor) |
| 2.3 | **Force Close Request** | Endpoint đóng Tờ trình + BUDGET_CANCEL hoàn tiền dư. Transition riêng trong Workflow. | BE + FE |
| 2.4 | **Reversal Entry** | Logic ghi bút toán âm khi huỷ/sửa ExpenseTransaction (CR-05: Soft Delete). | BE |

#### 🎯 Giai đoạn 3: Accounting Dispatcher & TransactionLink Graph (P2)
> **Mục tiêu:** Phân công kế toán, trực quan hoá dòng tiền.

| # | Hạng mục | Mô tả | Vai trò |
|---|----------|-------|---------|
| 3.1 | **Accounting Dispatcher** | Logic phân công KT viên dựa trên AccountingCategoryApprover. UI Kanban KT. | BE + FE |
| 3.2 | **TransactionLink Graph** | Trang hiển thị sơ đồ quan hệ Request ↔ Advance ↔ Payment (dùng ReactFlow). | FE |
| 3.3 | **Unified Search** | Global Search Bar trên Header, full-text search xuyên suốt chứng từ. | BE + FE |
| 3.4 | **Budget Dashboard nâng cao** | Báo cáo P&L, biểu đồ ExpenseTransaction theo kỳ. | FE |

---

### Mục 10.4: Sơ đồ Kiến trúc Tích hợp Mục tiêu (Target Architecture)

```
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND (NextJS + Ant Design)               │
│                                                                 │
│  Employee ← Position    BudgetOwner ← ApprovalTree              │
│       ↓                      ↓                                  │
│  Request Form ──→ Auto-select ApprovalTree from BudgetOwner     │
│       ↓                                                        │
│  Submit ──→ Workflow Engine                                     │
│       ↓         ↓                ↓                              │
│  BUDGET_HOLD   APPROVAL_ROUTE   EXPENSE_RECORD (new)            │
│       ↓         ↓                ↓                              │
│  BudgetPeriod  ApprovalRouter   ExpenseTransaction (new)        │
│  (Encumbered)  (PositionID →    (OLAP sổ cái chi phí)          │
│                 Employee by                                     │
│                 Department)                                     │
│       ↓                                                        │
│  Payment Approve ──→ BUDGET_COMMIT ──→ ExpenseTransaction       │
│  Force Close ──→ BUDGET_CANCEL ──→ Reversal Entry               │
└─────────────────────────────────────────────────────────────────┘
```

---

### Mục 10.5: Câu hỏi mở cần Stakeholder quyết định

1. **Gán Cây duyệt tự động hay thủ công?**
   - *Phương án A*: Tự động hoàn toàn — Khi chọn BudgetPeriod, hệ thống tự gán cây duyệt từ BudgetOwner, ẩn dropdown ApprovalTree.
   - *Phương án B*: Gợi ý + cho phép đổi — Tự động điền sẵn nhưng vẫn cho người dùng chọn cây khác.
   - *Phương án C*: Giữ nguyên thủ công.

2. **Mức độ ExpenseTransaction?**
   - Chỉ ghi khi Payment duyệt xong (đơn giản)?
   - Hay ghi chi tiết theo từng PaymentDetail (phức tạp, chính xác)?

3. **Force Close — Ai có quyền?**
   - Chỉ Admin/Người tạo?
   - Hay bất kỳ cấp duyệt nào cũng có thể ép đóng?

4. **Thứ tự ưu tiên 3 Giai đoạn?**
   - Có muốn đẩy nhanh Giai đoạn 1 (Khớp nối Approval+Budget) lên làm trước?
   - Hay có nội dung nào cần bổ sung/thay đổi?

---

## Mục 11: [Talk] Rà soát Đồng bộ Tài liệu Kỹ thuật (20:00 01/07/2026)
**Người tham gia:** BA, DBA, Stakeholder

### 11.1. Mục đích
Rà soát toàn bộ source code (59 entity files) qua GitNexus, đối chiếu với tài liệu kỹ thuật gốc trong `InternalPaymentSystem/`, phát hiện và sửa các sai lệch tích lũy từ v1.0.0 → v2.0.0.

### 11.2. Feedback từ Stakeholder
- **GAP 1.1 (Gán Position cho Employee):** ❌ **KHÔNG CẦN** — Employee đã có sẵn `PositionID` FK, không cần UI/logic mới.
- **GAP 1.2 (Auto-select ApprovalTree từ BudgetOwner):** Sửa lại — ApprovalTree liên quan đến **BudgetDepartment** / **BudgetApprovalTree**, KHÔNG PHẢI BudgetOwner. BudgetOwner không có cột `ApprovalTreeID`.

### 11.3. Phát hiện 14 nhóm sai lệch
Chi tiết tại: `_workspace/Compare/2026-07-01_Compare.md`

**Tóm tắt các thay đổi chính đã đồng bộ:**

| # | File | Nội dung sửa |
|---|------|-------------|
| 1 | `MasterData/MasterData_Databaseschema.md` | ApprovalTree v2.0.0, ApprovalDetail v2.0.0, Employee +PositionID, ApprovalDelegation đổi tên cột |
| 2 | `MasterData/MasterData_System.md` | Cấu trúc module backend (gộp org.controller, tách approval module) |
| 3 | `Master_Architect.md` | Frontend stack (Ant Design thay AG Grid), 59 bảng (thay 48), Transaction +5 cột Approval Snapshot |
| 4 | `Workflow/Workflow_Databaseschema.md` | Thêm StatusCategory, WorkflowHistory +3 cột Snapshot, bỏ FK cứng |
| 5 | `Workflow/Workflow_Backend.md` | Thêm EscalationService, StatusCategoryService, ExecutorFactory, 5 Budget Executors, ApprovalRouter 4 modes |
| 6 | `Budget/Budget_Databaseschema.md` | BudgetOwner bỏ ApprovalTreeID, BudgetApprovalTree +ExecutingDepartmentID, ExpenseTransaction sửa schema |
| 7 | `_workspace/db_schema_draft.md` | Đồng bộ BudgetOwner, BudgetApprovalTree, ExpenseTransaction |
| 8 | `Master_Requirement.md` | FR-MD-02/04/05 cập nhật mô tả v2.0.0 |

### 11.4. Nguyên tắc đã thống nhất
1. **PrimaryKey → id (uuid):** Toàn bộ entity dùng `id` (BaseEntity) thay vì `PrimaryKey`.
2. **Bỏ Denormalize cột không cần thiết:** Employee không denormalize DepartmentCode/Name, ApprovalDetail bỏ ApprovalCode/Name.
3. **BudgetOwner ≠ ApprovalTree:** Cây duyệt quản lý qua bảng trung gian `BudgetApprovalTree` (Budget + Department → ApprovalTree).
4. **Hybrid Architecture:** ApprovalTree dùng JSON `Nodes` cho UI, `ApprovalDetail` relational cho Engine.
5. **Snapshot Pattern:** WorkflowHistory lưu snapshot tên (TransitionName, StatusName) tại thời điểm thực hiện.

---




---

## 11. BA & DBA Rà soát và Cập nhật Tài liệu Module Chi tiết (20:15 01/07/2026)

Dựa trên kết quả đối chiếu từ báo cáo `Compare/2026-07-01_Compare.md` và GitNexus, BA và DBA đã tiến hành rà soát toàn bộ các thư mục module chi tiết và cập nhật các tài liệu Requirement, System, Databaseschema cho khớp với kiến trúc hệ thống hiện tại (v2.0.0).

### 11.1. Cập nhật Module Budget
- **BudgetOwner:** Đã cập nhật loại bỏ cột `ApprovalTreeID` trong tài liệu `Budget_Requirement.md`, `Budget_System.md`, và `Reuirement_Approved.md`. Cây duyệt phân giải động giờ thuộc về `BudgetApprovalTree`.
- **ExpenseTransaction:** Bổ sung cấu trúc sổ cái chi phí với các cột `id`, `Amount`, `ReferenceID`, `Status`, `TransactionDate`, và `BudgetOwnerID`.

### 11.2. Cập nhật Module MasterData
- **ApprovalTree & ApprovalDetail:** Cập nhật `MasterData_Requirement.md` phản ánh kiến trúc Hybrid Approval Tree (sử dụng JSON `Nodes` cho UI và `ApprovalDetail` phẳng hóa cho Backend), đồng thời `ApprovalType` nằm ở Header.
- **ApprovalDelegation:** Cập nhật bảng và yêu cầu ủy quyền với các trường `FromEmployeeID`, `ToEmployeeID`, `StartDate`, `EndDate`, `Reason`, loại bỏ các cột không còn sử dụng.
- **Employee:** Cấu trúc đã được xác nhận đã có sẵn `PositionID` để hỗ trợ `ApprovalRouterService`.

### 11.3. Cập nhật Module Workflow
- **WorkflowHistory:** Cập nhật `Workflow_Requirement.md` để phản ánh việc lưu Snapshot Name (`TransitionName`, `FromStatusName`, `ToStatusName`) nhằm tránh sai lệch UI khi dữ liệu gốc thay đổi.
- **StatusCategory:** Bổ sung khái niệm `StatusCategory` để quản lý nhóm màu trạng thái.

### 11.4. Cập nhật Module Transaction
- **Transaction Node:** Cập nhật `Transaction_Databaseschema.md` và `Transaction_System.md` đổi `PrimaryKey` thành `id`, `SEQ` thành nullable, và bổ sung 5 cột Snapshot phục vụ luồng duyệt (`CurrentApproverID`, `ApprovalTreeID`, `CurrentPriority`, `ApprovalTreeVersion`, `ApprovalType`).
- **TransactionLink:** Cập nhật đổi `PrimaryKey` thành `id`.
