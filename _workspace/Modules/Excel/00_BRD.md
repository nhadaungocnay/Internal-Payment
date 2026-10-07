# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE EXCEL (XỬ LÝ DỮ LIỆU BẢNG TÍNH & BÁO CÁO TÀI CHÍNH)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Trong nghiệp vụ Kế toán - Tài chính doanh nghiệp, Microsoft Excel là công cụ làm việc căn bản và phổ biến nhất. Module **Excel** cung cấp động cơ Xử lý Bảng tính Chuyên sâu (Advanced Spreadsheet Processing Engine) cho phép Nhập liệu hàng loạt (Bulk Import), Xuất dữ liệu chứng từ (Bulk Export) và Kết xuất các Báo cáo Tài chính - Ngân sách theo đúng mẫu biểu quy định của Bộ Tài chính Việt Nam.

### Mục tiêu cốt lõi:
1. **Nhập liệu Hàng loạt An toàn & Tự động Đối soát (Smart Bulk Import):** Cho phép import danh mục Ngân sách ban đầu (`Budget`), Bảng chấm công tính lương (`Payroll`), và Danh mục Sản phẩm/Chi phí từ file Excel với cơ chế Validate từng dòng (Row-by-row Validation) và báo lỗi chi tiết theo tọa độ ô (VD: `Lỗi tại Ô D12: Mã phòng ban không tồn tại`).
2. **Kết xuất Chứng từ Kế toán Theo Mẫu Chuẩn (Standard Accounting Voucher Export):** Tự động điền dữ liệu vào các biểu mẫu kế toán chuẩn: Phiếu Thu, Phiếu Chi, Giấy Đề Nghị Tạm Ứng, Giấy Thanh Toán Tạm Ứng, Bảng Kê Mua Hàng theo Thông tư 200 & Thông tư 133.
3. **Báo cáo Phân tích Ngân sách Động (Dynamic Budget Variance Reports):** Xuất báo cáo thực hiện ngân sách so với kế hoạch (Plan vs Actual Variance) với định dạng màu sắc trực quan, biểu đồ tiến độ và công thức tính toán nguyên bản (`SUM`, `AVERAGE`, `IF`).
4. **Xử lý Bất đồng bộ Hiệu năng Cao (Async Streaming & Memory Safety):** Sử dụng kỹ thuật Streaming xử lý dữ liệu lớn (hàng chục nghìn dòng giao dịch) mà không gây tràn bộ nhớ (Out-Of-Memory) của máy chủ.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Kế toán Quản trị / Kế toán Ngân sách** | Chuẩn bị và Import file Kế hoạch phân bổ ngân sách đầu năm (`Annual Budget Plan`), xuất báo cáo đối soát chi phí hàng tháng. |
| **Chuyên viên C&B / Nhân sự** | Import bảng dữ liệu chấm công và các khoản phụ cấp/thưởng vào kỳ tính lương (`Payroll`). |
| **Kế toán Thanh toán / Thủ quỹ** | Xuất hàng loạt Phiếu Chi, Giấy đề nghị thanh toán kèm chữ ký điện tử để lưu trữ hồ sơ giấy tờ kế toán vật lý. |
| **Ban Giám Đốc / Kiểm toán nội bộ** | Xuất Báo cáo Tổng quan Tình hình Giải ngân và Dự báo Dòng tiền toàn công ty. |

---

## 3. DANH MỤC BIỂU MẪU & BÁO CÁO EXCEL CHUẨN HÓA

```mermaid
graph TD
    A[Excel Processing Engine] --> B1[Biểu mẫu Kế toán Chuẩn TT200/TT133]
    A --> B2[Khuôn mẫu Nhập liệu Hàng loạt - Import Templates]
    A --> B3[Báo cáo Quản trị Tài chính - Management Reports]
    
    subgraph "Biểu Mẫu Kế Toán (Vouchers)"
        B1 --> C1[Mẫu 02-TT: Phiếu Chi Tiền Mặt]
        B1 --> C2[Mẫu 03-TT: Giấy Đề Nghị Tạm Ứng]
        B1 --> C3[Mẫu 04-TT: Giấy Thanh Toán Tạm Ứng]
        B1 --> C4[Ủy Nhiệm Chi Đa Ngân Hàng: VCB, TCB, MB, ACB]
    end
    
    subgraph "Nhập Liệu Hàng Loạt (Bulk Import)"
        B2 --> D1[Import Dự Toán Ngân Sách Đầu Năm]
        B2 --> D2[Import Bảng Lương & Phụ Cấp Nhân Sự]
        B2 --> D3[Import Danh Mục Sản Phẩm & Giá Trần]
    end
    
    subgraph "Báo Cáo Quản Trị (Analytics)"
        B3 --> E1[Báo Cáo Tình Hình Sử Dụng Ngân Sách - Plan vs Actual]
        B3 --> E2[Báo Cáo Chi Tiết Công Nợ Tạm Ứng Nhân Viên]
        B3 --> E3[Báo Cáo Chi Phí Theo Trung Tâm Chi Phí - Cost Center]
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-EXC-01: Quy trình Xác thực Dữ liệu 2 Bước (Dry-Run & Commit)
- Mọi thao tác Import dữ liệu từ Excel đều thực hiện qua 2 bước:
  1. **Bước 1 (Preview & Validate):** Hệ thống đọc file, kiểm tra toàn bộ ràng buộc (Khóa ngoại, Định dạng số, Trùng lặp mã, Hạn mức). Trả về danh sách chi tiết các dòng Hợp lệ và dòng Bị lỗi.
  2. **Bước 2 (Execute Commit):** Người dùng xác nhận thực thi. Hệ thống áp dụng Transaction DB để ghi dữ liệu, đảm bảo nguyên tắc: *Một dòng lỗi nghiêm trọng có thể hủy bỏ toàn bộ lô (Rollback) hoặc chỉ import các dòng hợp lệ theo tùy chọn của người dùng*.

### BR-EXC-02: Giữ Nguyên Công Thức & Định Dạng (Formula Preservation)
- Các file báo cáo xuất ra bắt buộc phải giữ lại định dạng số kế toán (vd: `#,##0 VND`, ngày tháng `DD/MM/YYYY`) và các công thức tính tổng (`SUM(D5:D20)`) thay vì chỉ in giá trị số tĩnh (Hardcoded values).

### BR-EXC-03: Bảo Mật Dữ Liệu và Quyền Truy Cập theo Workspace
- Dữ liệu xuất ra file Excel chỉ chứa thông tin trong phạm vi `Workspace` mà người dùng đang làm việc.
- Các trường thông tin nhạy cảm (như Lương chi tiết từng cá nhân) bắt buộc phải kiểm tra quyền `CAN_VIEW_SALARY` trước khi cho phép xuất ra file.

### BR-EXC-04: Giới Hạn Tải & Xử Lý Tệp Tin Lớn
- Dung lượng file Excel tải lên tối đa là 20MB hoặc tối đa 50,000 dòng dữ liệu.
- Các file có kích thước lớn hơn 5,000 dòng sẽ tự động được chuyển sang xử lý trong tác vụ ngầm (Background Job Queue) và gửi thông báo khi hoàn tất.

---

## 5. QUY TRÌNH IMPORT DỮ LIỆU HÀNG LOẠT (DRY-RUN FLOW)

```mermaid
sequenceDiagram
    autonumber
    actor KT as Kế toán Ngân sách
    participant FE as Frontend Web Client
    participant API as Excel Import Service
    participant VAL as Business Validator
    participant DB as System Database

    KT->>FE: Tải lên file Excel dự toán ngân sách
    FE->>API: POST /api/v1/excel/validate-import (File Binary, Type: 'BUDGET_PLAN')
    API->>VAL: Đọc từng dòng (Row Streaming) & Đối soát Danh mục Phòng ban, Khoản mục Chi phí
    VAL-->>API: Trả về Báo cáo: 150 Dòng Hợp lệ, 2 Dòng Lỗi (Dòng 14: Mã sai, Dòng 89: Số âm)
    API-->>FE: Hiển thị giao diện xem trước (Preview Modal) với cảnh báo đỏ tại các ô lỗi
    
    KT->>FE: Bấm xác nhận "Chỉ import 150 dòng hợp lệ"
    FE->>API: POST /api/v1/excel/commit-import (ImportSessionId)
    API->>DB: Thực thi Batch Insert trong Database Transaction
    DB-->>API: Ghi nhận thành công
    API-->>FE: Thông báo hoàn tất phân bổ ngân sách
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Super Admin | Kế toán trưởng | Kế toán viên | HR C&B | Nhân viên thường |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Tải mẫu biểu chuẩn (Template) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Import Ngân sách / Danh mục Master Data | ✅ | ✅ | ❌ | ❌ | ❌ |
| Import Bảng lương & Phụ cấp | ✅ | ✅ | ❌ | ✅ | ❌ |
| Xuất Phiếu Chi, Giấy Đề Nghị Tạm Ứng | ✅ | ✅ | ✅ | ❌ | ✅ (Phiếu của mình) |
| Xuất Báo cáo Quản trị Tổng hợp Doanh nghiệp | ✅ | ✅ | ❌ | ❌ | ❌ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Người dùng chỉnh sửa cấu trúc cột trong file mẫu:**
   - Hệ thống tự động nhận diện tiêu đề cột (`Header Matching`) thay vì chỉ dựa vào vị trí chỉ số cột tĩnh (Column Index), giúp tránh lỗi khi người dùng vô tình chèn thêm cột trống.
2. **Ký tự đặc biệt hoặc lỗi mã hóa Font chữ (Encoding Issue):**
   - Hỗ trợ toàn diện bảng mã Tiếng Việt Unicode (UTF-8) và TCVN3/VNI cũ, tự động chuẩn hóa về UTF-8 trước khi lưu vào CSDL.
3. **Mất kết nối mạng giữa chừng khi tải tệp báo cáo lớn:**
   - Cung cấp tính năng "Lịch sử Kết xuất Báo cáo" (`Export History`), cho phép người dùng tải lại tệp tin đã tạo trong vòng 48 giờ mà không cần chạy lại truy vấn báo cáo.
