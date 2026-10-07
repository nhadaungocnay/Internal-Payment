# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE EXPENSE (QUẢN LÝ DANH MỤC CHI PHÍ)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Module **Expense** là trái tim của hệ thống phân loại tài chính và kiểm soát định mức chi tiêu trong toàn bộ hệ thống Thanh Toán Nội Bộ (TTNB). Mọi nghiệp vụ phát sinh từ Đề xuất Mua sắm (`Request`), Tạm ứng (`Advance`), Thanh toán (`Payment`) đến Hạch toán Chi phí thực tế (`ExpenseTransaction`) đều bắt buộc phải gắn liền với một khoản mục chi phí được định danh trong module này.

### Mục tiêu cốt lõi:
1. **Chuẩn hóa Danh mục Tài khoản & Khoản mục Chi phí:** Phân cấp 2 tầng (`ExpenseCategory` $\rightarrow$ `ExpenseSubCategory`) tương thích hoàn toàn với Hệ thống Tài khoản Kế toán Việt Nam (Thông tư 200/2014/TT-BTC & Thông tư 133/2016/TT-BTC).
2. **Kiểm soát Trung tâm Chi phí (Cost Center Allocation):** Gắn mã chi phí với từng Phòng ban/Dự án/Workspace để phục vụ báo cáo phân tích hiệu quả chi phí (P&L nội bộ).
3. **Thiết lập Quy tắc Ngân sách & Hạn mức (Budget Rule Binding):** Định nghĩa khoản mục nào được phép vượt ngân sách, khoản mục nào bắt buộc phải có Đơn hàng/Hợp đồng đính kèm, và tỷ lệ phân bổ mặc định.
4. **Tích hợp Tự động hóa Kế toán:** Tự động định khoản Nợ/Có (Debit/Credit Account) khi phát sinh giao dịch thanh toán hoặc quyết toán tạm ứng.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Kế toán trưởng / CFO** | Phê duyệt sơ đồ cây danh mục chi phí toàn công ty, thiết lập mã tài khoản kế toán, cấu hình chính sách kiểm soát chi phí trọng yếu. |
| **Kế toán Tổng hợp / Quản trị** | Khởi tạo, cập nhật nhóm chi phí (`ExpenseCategory`), mã chi tiết (`ExpenseSubCategory`), gán mã tài khoản Nợ/Có mặc định, khóa các mã chi phí ngưng sử dụng. |
| **Nhân viên / Người tạo đề xuất** | Tra cứu danh mục chi phí khi lập Đề xuất mua sắm, Tạm ứng, hoặc Thanh toán; chọn đúng mã chi phí theo bản chất nghiệp vụ. |
| **Hệ thống Workflow / Budget Engine** | Tự động kiểm tra tính hợp lệ của mã chi phí, ràng buộc số dư ngân sách khả dụng theo kỳ (`BudgetPeriod`) và khóa giao dịch nếu mã chi phí bị vô hiệu hóa. |

---

## 3. CẤU TRÚC PHÂN CẤP DANH MỤC CHI PHÍ (EXPENSE TAXONOMY)

Cấu trúc phân loại chi phí được thiết kế theo 2 cấp độ trực quan kết hợp phân loại kế toán quản trị:

```mermaid
graph TD
    A[Mã Chi Phí Cấp 1: ExpenseCategory] --> B1[ExpenseSubCategory: Chi phí Văn phòng phẩm]
    A --> B2[ExpenseSubCategory: Chi phí Tiếp khách - Đối ngoại]
    A --> B3[ExpenseSubCategory: Chi phí Thuê văn phòng & Điện nước]
    
    subgraph "Thuộc tính Khoản mục Con (ExpenseSubCategory)"
        B1 --> C1[Mã Kế Toán: TK 6422 / TK 6427 / TK 641]
        B1 --> C2[Trung tâm chi phí / Bộ phận áp dụng]
        B1 --> C3[Cờ bắt buộc Hóa đơn VAT / Hợp đồng]
        B1 --> C4[Trạng thái: Active / Inactive]
    end
```

### Các nhóm chi phí chính trong doanh nghiệp:
1. **Nhóm Chi phí Quản lý Doanh nghiệp (TK 642):**
   - 6421: Chi phí nhân viên quản lý (Lương, thưởng, phụ cấp, BHXH).
   - 6422: Chi phí vật liệu quản lý (Giấy tờ, văn phòng phẩm, công cụ dụng cụ nhỏ).
   - 6423: Chi phí đồ dùng văn phòng.
   - 6425: Thuế, phí và lệ phí (Thuế môn bài, phí đường bộ, lệ phí công chứng).
   - 6427: Chi phí dịch vụ mua ngoài (Thuê nhà, internet, điện thoại, phần mềm SaaS).
   - 6428: Chi phí bằng tiền khác (Tiếp khách, hội nghị, công tác phí).
2. **Nhóm Chi phí Bán hàng (TK 641):**
   - 6411: Chi phí nhân viên bán hàng.
   - 6412: Chi phí bao bì, vận chuyển hàng hóa.
   - 6417: Dịch vụ mua ngoài (Quảng cáo Google/Facebook, hoa hồng đại lý).
   - 6418: Chi phí bằng tiền khác (Hội chợ triển lãm, sampling).
3. **Nhóm Chi phí Dự án / Sản xuất (TK 154 / TK 627):**
   - Chi phí trực tiếp phục vụ triển khai hợp đồng khách hàng.

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-EXP-01: Tính Duy Nhất & Mã Hóa Danh Mục
- Mã danh mục cấp 1 (`ExpenseCategory.code`) và cấp 2 (`ExpenseSubCategory.code`) phải là duy nhất trong cùng một `Workspace`.
- Mã được chuẩn hóa viết hoa không dấu, phân tách bằng dấu gạch ngang (VD: `CP-QLDN-001`, `CP-TIEP-KHACH`).

### BR-EXP-02: Ràng Buộc Khóa Toàn Vẹn Dữ Liệu (Referential Integrity)
- Không được phép xóa vật lý (`Hard Delete`) bất kỳ `ExpenseCategory` hay `ExpenseSubCategory` nào nếu đã có giao dịch phát sinh (`Payment`, `Request`, `Advance`, `BudgetTransferDetail`, `ExpenseTransaction`).
- Khi không còn nhu cầu sử dụng, Kế toán chỉ được chuyển cờ `isActive = false`. Hệ thống sẽ ẩn mã khỏi các màn hình tạo mới giao dịch nhưng vẫn bảo toàn lịch sử báo cáo.

### BR-EXP-03: Tự Động Định Khoản Tài Khoản Kế Toán (Auto-Posting)
- Mỗi `ExpenseSubCategory` được cấu hình sẵn cặp Tài khoản Nợ (`debitAccount`) và Tài khoản Có (`creditAccount`) mặc định.
- Khi giao dịch thanh toán chuyển sang trạng thái `PAID`, hệ thống tự sinh bản ghi `ExpenseTransaction` với số liệu hạch toán chính xác theo mã chi phí đã chọn.

### BR-EXP-04: Ràng Buộc Hạn Mức Tối Đa & Cảnh Báo (Threshold & Approval Escalation)
- Cho phép thiết lập `maxAmountPerTransaction` trên từng mã chi phí (VD: Tiếp khách không quá 5,000,000 VND / giao dịch nếu không có phê duyệt đặc biệt của Tổng Giám Đốc).
- Nếu Đề xuất vượt hạn mức định trước của khoản mục chi phí, Workflow sẽ tự động kích hoạt bước phê duyệt bổ sung (`Escalation Step`).

---

## 5. QUY TRÌNH LUỒNG DỮ LIỆU (DATA FLOW & MERMAID)

```mermaid
sequenceDiagram
    autonumber
    actor KT as Kế toán Quản trị
    actor NV as Nhân viên lập đề xuất
    participant API as Backend Expense Service
    participant DB as PostgreSQL Database
    participant WF as Workflow & Budget Engine

    KT->>API: Tạo Nhóm Chi phí (ExpenseCategory) & Mã Con (ExpenseSubCategory)
    API->>DB: Lưu danh mục + Gán TK Kế toán (6422/6427) + Trạng thái Active
    
    NV->>API: Lập Đề xuất Thanh toán / Mua sắm (Chọn ExpenseSubCategory)
    API->>DB: Kiểm tra mã chi phí có Active không?
    API->>WF: Kiểm tra hạn mức chi phí & Số dư Ngân sách tương ứng
    
    alt Hợp lệ và Còn ngân sách
        WF-->>NV: Chấp thuận giao dịch, tiến hành luồng phê duyệt
    else Mã chi phí bị khóa hoặc Vượt hạn mức
        WF-->>NV: Báo lỗi: Mã chi phí không khả dụng hoặc vượt định mức cho phép
    end
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Admin / CFO | Kế toán Quản trị | Trưởng phòng | Nhân viên |
| :--- | :---: | :---: | :---: | :---: |
| Xem danh mục chi phí | ✅ | ✅ | ✅ | ✅ |
| Tạo mới / Sửa Nhóm chi phí (`Category`) | ✅ | ✅ | ❌ | ❌ |
| Tạo mới / Sửa Khoản mục con (`SubCategory`) | ✅ | ✅ | ❌ | ❌ |
| Khóa / Vô hiệu hóa mã chi phí (`isActive`) | ✅ | ✅ | ❌ | ❌ |
| Cấu hình Mã Tài khoản Kế toán (TK Nợ/Có) | ✅ | ✅ | ❌ | ❌ |
| Xem Báo cáo Phân tích Chi phí theo Khoản mục | ✅ | ✅ | ✅ (Bộ phận) | ❌ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Thay đổi Mã Tài khoản kế toán giữa kỳ:**
   - Các giao dịch đã hạch toán (`PAID`) giữ nguyên mã tài khoản lịch sử tại thời điểm duyệt.
   - Các giao dịch mới tạo sau thời điểm cập nhật sẽ áp dụng mã tài khoản mới.
2. **Trùng lặp tên hoặc mã chi phí:**
   - Hệ thống chặn ngay tại tầng DTO Validation và Database Unique Index, trả về mã lỗi `409 Conflict: Expense code already exists in workspace`.
3. **Cố gắng xóa mã chi phí đã có ngân sách phân bổ:**
   - Hệ thống từ chối xóa, hướng dẫn người dùng tắt kích hoạt (`Deactivate`) hoặc chuyển số dư ngân sách còn lại sang mã chi phí khác thông qua tính năng `Budget Transfer`.
