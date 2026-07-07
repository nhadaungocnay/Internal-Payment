# PHÊ DUYỆT KIẾN TRÚC: MODULE TRANSACTION & UNIFIED SEARCH
*Ngày phê duyệt: 2026-06-19*
*Trạng thái: **APPROVED***
*Quyết định bởi: CFO/Sếp & Systems Architect*

---

## 1. QUYẾT ĐỊNH VỀ BẢNG `Transaction` (NODE TRUNG TÂM)

**Vấn đề:** 
Có nên xóa bỏ bảng `Transaction` và dùng bảng `TransactionLink` để nối trực tiếp ID của các chứng từ (Request, Payment...) với nhau nhằm tinh gọn Database hay không?

**Quyết định: GIỮ LẠI VÀ NÂNG CẤP BẢNG `Transaction`**
Không xóa bảng `Transaction`. Ngược lại, chúng ta sẽ biến nó từ một "Nút đệm thụ động" thành **"Bộ não điều phối"** và **"Index Server"** của toàn bộ hệ thống bằng 2 nâng cấp kiến trúc lõi dưới đây.

---

## 2. NÂNG CẤP KIẾN TRÚC 1: ĐIỀU KHIỂN TRẠNG THÁI TẬP TRUNG

### Chi tiết thay đổi Model:
1. **Loại bỏ phân tán:** Cắt bỏ hoàn toàn 6 cột liên quan đến Workflow (`WorkflowID`, `WorkflowCode`, `WorkflowName`, `StatusID`, `StatusCode`, `StatusName`) khỏi 6 bảng chứng từ nghiệp vụ (`Request`, `Payment`, `Advance`, `Purchase`, `BudgetTransfer`, `BudgetChange`).
2. **Tập trung hóa:** Chuyển 6 cột này về duy nhất bảng `Transaction`.

### Lợi ích đạt được:
- **Tách biệt State vs Data:** Các bảng chứng từ giờ đây chỉ thuần túy lưu trữ Dữ liệu (Amount, Reason, User...). Toàn bộ Trạng thái vòng đời (Draft -> Pending -> Approved) do bảng `Transaction` gánh vác.
- **Single Source of Truth cho Workflow Engine:** Hệ thống chuyển bước Workflow giờ chỉ cần UPDATE trên đúng 1 bảng `Transaction` (`updateTransactionStatus()`), bất kể chứng từ bên dưới là gì. Giảm tối đa sự rườm rà cho Backend.

---

## 3. NÂNG CẤP KIẾN TRÚC 2: UNIFIED SEARCH ENGINE (TÌM KIẾM TOÀN CỤC)

### Chi tiết thay đổi Model:
1. Bổ sung thêm cột `Title` (nvarchar 500) vào bảng `Transaction`. Khi lưu chứng từ, Backend sẽ bốc một trường nội dung (VD: Lý do mua sắm) ném vào cột này làm Trích yếu.
2. Bổ sung thêm cột `SearchVector` (tsvector/Full-Text Index) vào bảng `Transaction` để đánh chỉ mục tìm kiếm.

### Lợi ích đạt được (Đột phá Hiệu năng):
- **O(1) Global Search:** Thay vì phải chạy lệnh `LIKE` và `UNION ALL` gộp kết quả từ 6 bảng khổng lồ (Request, Payment...), thanh Search tổng trên Header chỉ cần chọc thẳng vào bảng `Transaction`. Database sẽ lật mục lục Inverted Index (SearchVector) và trả về kết quả ngay lập tức (giống Spotlight trên Mac).
- **Tránh Full Table Scan, Tối ưu I/O:** Bảng `Transaction` là một bảng rất "gầy" (ít cột). Quét một bảng gầy có Full-Text Index tiết kiệm hàng nghìn lần dung lượng RAM so với việc quét các bảng chứng từ "béo".
- **Dropdown thông minh:** API `GET /api/search` sẽ gọi vào bảng Transaction và trả về ngay bộ khung: `[Mã số] - [Trích yếu] - [Loại] - [Trạng thái]` để UI render trực tiếp gợi ý cho người dùng.

---

## 4. TỔNG KẾT
Với quyết định này, chúng ta đã chốt chặn được 3 rủi ro chí mạng:
1. Tránh được lỗi **Polymorphic Foreign Keys** (Khóa ngoại đa hình) ở cấp độ CSDL.
2. Giữ được một **Global Event Log** nguyên vẹn phục vụ Kiểm toán.
3. Giải quyết triệt để bài toán **Performance Tìm kiếm** khi dữ liệu phình to lên hàng triệu bản ghi sau nhiều năm hoạt động.
