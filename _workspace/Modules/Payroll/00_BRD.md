# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE PAYROLL (QUẢN LÝ CHI TRẢ LƯƠNG & PHÚC LỢI)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Module **Payroll** là cấu phần xử lý các khoản chi định kỳ lớn nhất và nhạy cảm nhất của doanh nghiệp, bao gồm: Lương cơ bản, Lương hiệu quả (KPI/Doanh số), Phụ cấp, Tiền làm thêm giờ (Overtime), Khấu trừ Bảo hiểm Xã hội/Y tế/Thất nghiệp (BHXH/BHYT/BHTN), Thuế Thu nhập Cá nhân (TNCN) và các khoản Thưởng/Trợ cấp đặc thù.

### Mục tiêu cốt lõi:
1. **Tích hợp Tự động với Ngân sách Chi phí Nhân sự (Budget Integration):** Tự động đối chiếu tổng quỹ lương thực chi với Ngân sách Lương theo chu kỳ tháng (`BudgetPeriod` thuộc nhóm Chi phí 6421/6411), cảnh báo sớm tình trạng bội chi quỹ lương.
2. **Quản lý Chi tiết Bảng lương theo Nhân viên (Granular Payroll Details):** Lưu vết chi tiết từng cấu phần thu nhập và khấu trừ cho từng nhân sự (`PayrollDetail`), đảm bảo tính minh bạch và bảo mật thông tin thu nhập.
3. **Luồng Phê duyệt Đa cấp Bảo mật Cao (Confidential Workflow):** Quy trình phê duyệt bảng lương riêng biệt từ Phòng Nhân sự $\rightarrow$ Kế toán trưởng $\rightarrow$ Tổng Giám Đốc với phân quyền bảo mật cấp trường dữ liệu (Field-level security).
4. **Tích hợp Chi trả Hàng loạt (Batch Payment Disbursal):** Tự động chuyển đổi Bảng lương đã duyệt thành Lô đề xuất thanh toán (`Payment`) để ngân hàng thực hiện chi lương qua cổng điện tử (VND/Banking Export).

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Chuyên viên C&B / Trưởng phòng Nhân sự** | Tổng hợp công, tính toán các khoản phụ cấp/thưởng/khấu trừ, import/khởi tạo kỳ tính lương (`Payroll`), kiểm tra tính chính xác của từng dòng nhân viên. |
| **Kế toán Tiền lương (Payroll Accountant)** | Đối chiếu số liệu BHXH, thuế TNCN, tạm ứng lương trong kỳ (`Advance`), kiểm tra số dư ngân sách quỹ lương trước khi trình duyệt. |
| **Kế toán trưởng / CFO** | Phê duyệt tổng quỹ lương, nguồn vốn chi trả, cân đối dòng tiền và ký duyệt bảng lương tổng thể. |
| **Tổng Giám Đốc (CEO)** | Phê duyệt cấp cuối cùng trước khi chuyển sang trạng thái sẵn sàng chi trả (`READY_FOR_PAYMENT`). |
| **Thủ quỹ / Kế toán Thanh toán** | Thực hiện lệnh chuyển tiền ngân hàng theo lô, cập nhật mã giao dịch ủy nhiệm chi (UNC) và xác nhận hoàn tất chi lương (`PAID`). |
| **Nhân viên (Employee)** | Xem phiếu lương điện tử cá nhân (Payslip) với thông tin thu nhập riêng tư, phản hồi khiếu nại lương nếu có sai sót. |

---

## 3. CẤU TRÚC DỮ LIỆU & CÁC KHOẢN MỤC THU NHẬP - KHẤU TRỪ

```mermaid
graph TD
    A[Kỳ Tính Lương: Payroll] --> B[Danh sách Nhân viên: PayrollDetail]
    
    subgraph "Cấu phần Thu nhập (Gross Earnings)"
        B --> C1[Lương Cơ bản / Hợp đồng]
        B --> C2[Lương Hiệu quả / Thưởng KPI]
        B --> C3[Phụ cấp Ăn trưa, Xăng xe, Điện thoại]
        B --> C4[Tiền Làm thêm giờ - OT 150%, 200%, 300%]
    end
    
    subgraph "Cấu phần Khấu trừ (Deductions)"
        B --> D1[BHXH: 8%, BHYT: 1.5%, BHTN: 1%]
        B --> D2[Thuế Thu nhập Cá nhân - Lũy tiến từng phần]
        B --> D3[Khấu trừ Tạm ứng trong kỳ - Advance Deduction]
        B --> D4[Các khoản giảm trừ khác: Công đoàn, Phạt vi phạm]
    end
    
    subgraph "Lương Thực Lĩnh (Net Salary)"
        C1 & C2 & C3 & C4 --> E[Tổng Thu Nhập Gross]
        D1 & D2 & D3 & D4 --> F[Tổng Các Khoản Khấu Trừ]
        E & F --> G[Lương Thực Nhận = Gross - Deductions]
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-PAY-01: Định danh Kỳ Lương Duy Nhất
- Mỗi phòng ban/chi nhánh chỉ tồn tại duy nhất một bảng lương chính thức cho một kỳ tháng (`month`/`year`). Ví dụ: `PAYROLL-2026-03-ALL`.
- Nếu có điều chỉnh sau kỳ, phải lập bảng lương bổ sung (`Supplementary Payroll`) với mã phụ rõ ràng.

### BR-PAY-02: Khóa Dữ Liệu Bảng Lương (Payroll Immutability)
- Khi Bảng lương ở trạng thái `APPROVED` hoặc `PAID`, toàn bộ các bản ghi `PayrollDetail` bị khóa cứng (Read-only). Không ai có quyền sửa số tiền lương, thuế hoặc phụ cấp.
- Mọi điều chỉnh sai sót phát sinh sau khi duyệt phải được hạch toán bù trừ vào kỳ tính lương kế tiếp (Kỳ N+1).

### BR-PAY-03: Tự Động Đối Trừ Tạm Ứng (Auto Advance Clearing)
- Hệ thống tự động quét các khoản tạm ứng lương hoặc tạm ứng cá nhân (`Advance`) của nhân viên trong kỳ đang có trạng thái `DISBURSED` và cờ trừ lương (`deductFromSalary = true`).
- Số tiền tạm ứng sẽ tự động điền vào cột Khấu trừ Tạm ứng (`advanceDeduction`), làm giảm lương thực lĩnh và tự động tạo phiếu quyết toán hoàn ứng (`AdvanceRefund` qua phương thức `SALARY_DEDUCTION`).

### BR-PAY-04: Ràng Buộc Khả Dụng Ngân Sách Quỹ Lương
- Trước khi trình duyệt Bảng lương lên Ban Giám Đốc, hệ thống sẽ gọi sang Module `Budget` để kiểm tra số dư Ngân sách Chi phí Nhân sự kỳ hiện tại.
- Nếu `Tổng Quỹ Lương Gross + Chi phí BHXH Doanh nghiệp đóng > Ngân sách khả dụng`: Hệ thống cảnh báo đỏ và yêu cầu Kế toán trưởng thực hiện Điều chuyển ngân sách (`Budget Transfer`) trước khi duyệt.

---

## 5. QUY TRÌNH DUYỆT & CHI TRẢ LƯƠNG (PAYROLL WORKFLOW)

```mermaid
sequenceDiagram
    autonumber
    actor HR as Chuyên viên HR/C&B
    actor KT as Kế toán Tiền lương
    actor CFO as Giám đốc Tài chính / CEO
    participant PR as Payroll Service
    participant BG as Budget Engine
    participant PM as Payment Module
    actor BANK as Ngân hàng / Thủ quỹ

    HR->>PR: Import file chấm công & Khởi tạo Bảng lương kỳ (Draft)
    PR->>PR: Tính toán Gross, BHXH, Thuế TNCN, Quét tạm ứng (Advance)
    HR->>KT: Chuyển Kế toán kiểm tra số liệu
    KT->>BG: Kiểm tra số dư Ngân sách Lương theo kỳ
    BG-->>KT: Xác nhận ngân sách hợp lệ
    KT->>CFO: Trình duyệt Bảng lương tổng thể
    CFO->>PR: Ký duyệt (Status -> APPROVED)
    
    PR->>PM: Tự động tạo Đề xuất Thanh toán Lô (Batch Payment)
    PM->>BANK: Kế toán xuất file UNC chi lương qua Ngân hàng
    BANK-->>PM: Xác nhận điện chuyển tiền thành công
    PM->>PR: Cập nhật trạng thái PAID + Phát hành Phiếu lương điện tử (Payslip)
```

---

## 6. MA TRẬN PHÂN QUYỀN & BẢO MẬT DỮ LIỆU (DATA CONFIDENTIALITY)

| Chức năng | Admin / CEO | CFO / Kế toán trưởng | HR C&B | Kế toán viên | Nhân viên thường |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Tạo mới / Import bảng lương | ✅ | ✅ | ✅ | ❌ | ❌ |
| Xem bảng lương toàn công ty | ✅ | ✅ | ✅ | ❌ | ❌ |
| Phê duyệt bảng lương | ✅ | ✅ | ❌ | ❌ | ❌ |
| Xem phiếu lương cá nhân | ✅ | ✅ | ✅ | ✅ | ✅ (Chỉ của mình) |
| Xuất file chuyển tiền ngân hàng | ✅ | ✅ | ❌ | ✅ (Được ủy quyền) | ❌ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Nhân viên nghỉ việc giữa kỳ:**
   - Hỗ trợ tính lương theo số ngày công thực tế (`actualWorkDays / standardWorkDays`).
   - Tự động giữ lại tiền lương thực lĩnh nếu nhân viên chưa bàn giao tài sản hoặc còn nợ tạm ứng chưa hoàn.
2. **Lỗi chuyển khoản ngân hàng (Sai số tài khoản / Tên người thụ hưởng):**
   - Lô thanh toán chỉ đánh dấu thành công cho các tài khoản hợp lệ.
   - Các dòng lỗi được đánh dấu `PAYMENT_FAILED` để kế toán cập nhật lại thông tin ngân hàng và bấm chi trả lại riêng cho nhân sự đó.
3. **Điều chỉnh thuế TNCN quyết toán năm:**
   - Hệ thống cho phép nhập cột "Quyết toán thuế TNCN cuối năm" vào kỳ lương tháng 12 hoặc tháng 3 năm sau (số âm nếu được hoàn thuế, số dương nếu phải nộp thêm).
