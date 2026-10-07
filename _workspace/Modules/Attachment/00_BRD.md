# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE ATTACHMENT (QUẢN LÝ TỆP TIN & CHỨNG TỪ ĐIỆN TỬ)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Trong nghiệp vụ Kế toán và Thanh toán Doanh nghiệp, **Chứng từ kế toán** là căn cứ pháp lý duy nhất để hạch toán chi phí hợp lệ và khấu trừ thuế theo quy định của Luật Kế toán Việt Nam. Module **Attachment** chịu trách nhiệm lưu trữ, quản lý vòng đời, xác thực tính toàn vẹn và trích xuất dữ liệu tự động cho toàn bộ các loại tài liệu đính kèm phát sinh trong hệ thống.

### Mục tiêu cốt lõi:
1. **Lưu trữ Đa hình Linh hoạt (Polymorphic Attachment Engine):** Cho phép gắn tệp tin đính kèm vào bất kỳ đối tượng nghiệp vụ nào (`Request`, `Payment`, `Advance`, `ExpenseTransaction`, `Comment`) thông qua cặp trường `entityType` và `entityId`.
2. **Khóa Đóng băng Chứng từ Khi Đã Phê Duyệt (Immutability & Anti-Tampering):** Khi một phiếu thanh toán hoặc tạm ứng đã được duyệt (`APPROVED`/`PAID`), toàn bộ tệp chứng từ đính kèm sẽ bị đóng băng vĩnh viễn (Read-only), ngăn chặn mọi hành vi thay thế hoặc xóa bỏ hóa đơn nhằm gian lận tài chính.
3. **Trích xuất Hóa Đơn Điện Tử Tự Động (OCR & XML Ingestion):** Hỗ trợ đọc tệp XML hóa đơn điện tử chuẩn Tổng cục Thuế (theo Thông tư 78/2021/TT-BTC) và tệp PDF để tự động trích xuất: Mã số thuế người bán, Số hóa đơn, Ngày ký, Tổng tiền trước thuế, Tiền thuế GTGT và Mã tra cứu.
4. **Bảo mật Tệp tin Nâng cao (Secure Signed URLs & Storage):** Lưu trữ trên hạ tầng an toàn (S3-compatible / MinIO / Local Secure Storage), tạo đường dẫn có chữ ký số (Presigned URL) với thời gian hết hạn cụ thể, ngăn chặn tải trái phép từ bên ngoài.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Nhân viên lập Đề xuất** | Tải lên hóa đơn điện tử (PDF, XML), báo giá nhà cung cấp, hợp đồng, biên bản bàn giao nghiệm thu. |
| **Kế toán Kiểm soát Chứng từ** | Kiểm tra tính hợp lệ của hóa đơn (chữ ký số nhà cung cấp còn hiệu lực, đúng mã số thuế công ty), xác nhận tính đầy đủ của bộ hồ sơ thanh toán. |
| **Kiểm toán viên (Auditor)** | Xem và tải về toàn bộ gói hồ sơ chứng từ đính kèm phục vụ công tác thanh kiểm tra quyết toán thuế. |
| **OCR & AI Extraction Engine** | Tự động phân tích tệp hóa đơn, so khớp tổng tiền hóa đơn với số tiền đề nghị thanh toán. |

---

## 3. PHÂN LOẠI CHỨNG TỪ & VÒNG ĐỜI LƯU TRỮ (ATTACHMENT LIFECYCLE)

```mermaid
graph TD
    A[Tệp tin Tải lên: File Upload] --> B1[Hóa đơn Điện tử: XML / PDF]
    A --> B2[Hợp đồng & Phụ lục: PDF / DOCX]
    A --> B3[Biên bản Bàn giao & Nghiệm thu]
    A --> B4[Báo giá & Đề xuất Kỹ thuật]
    
    subgraph "Xử lý Trích xuất Thông minh (Smart Ingestion)"
        B1 --> C1[OCR & Parser XML Thông tư 78]
        C1 --> C2[Lấy MST, Số HĐ, Tiền Thuế, Tiền Hàng]
        C2 --> C3[Tự động điền Form Thanh Toán]
    end
    
    subgraph "Vòng Đời Trạng Thái (Lifecycle State)"
        B1 & B2 & B3 & B4 --> D1[Draft / Open: Cho phép Sửa / Xóa]
        D1 -- "Giao dịch được Duyệt" --> D2[Locked / Immutable: Khóa Cứng Vĩnh Viễn]
        D2 -- "Lưu trữ Pháp lý 10 Năm" --> D3[Archived Secure Storage]
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-ATT-01: Ràng buộc Định dạng và Dung lượng Tệp
- Cho phép các định dạng tệp chuẩn: `.pdf`, `.xml`, `.png`, `.jpg`, `.jpeg`, `.xlsx`, `.docx`, `.zip`.
- Giới hạn dung lượng tối đa: 25MB đối với tài liệu đơn lẻ, và 50MB cho tệp nén đính kèm nhiều chứng từ.
- Tệp tải lên được quét mã độc (Malware scan) và kiểm tra Magic Bytes để chống giả mạo đuôi tệp.

### BR-ATT-02: Quy tắc Khóa Chứng từ Bất Biến (Immutability Rule)
- Khi giao dịch chủ thể chuyển sang các trạng thái: `APPROVED`, `DISBURSED`, `PAID`, `RECONCILED`:
  - Thao tác `DELETE /attachments/:id` bị chặn hoàn toàn (trả về lỗi `403 Forbidden: Cannot delete attachments of an approved transaction`).
  - Không ai, kể cả Admin hệ thống, được quyền ghi đè nội dung tệp.

### BR-ATT-03: Kiểm tra Trùng lặp Hóa đơn (Duplicate Invoice Detection)
- Khi tải lên Hóa đơn điện tử có mã số thuế (`sellerTaxCode`) và số hóa đơn (`invoiceNumber`), hệ thống kiểm tra trong toàn bộ hệ thống:
- Nếu hóa đơn này đã từng được sử dụng để thanh toán hoặc tạm ứng trong một giao dịch khác: Hệ thống lập tức báo động đỏ chặn trùng lặp thanh toán (`409 Conflict: Invoice already used in Payment #PAY-2026-0045`).

### BR-ATT-04: Lưu vết Băm Toàn Vẹn (SHA-256 Hash Verification)
- Mỗi tệp đính kèm được tính toán mã băm `sha256Checksum` tại thời điểm tải lên và lưu trữ trong CSDL.
- Phục vụ xác thực trước Tòa án hoặc Cơ quan Thuế rằng tệp tin không bị can thiệp chỉnh sửa kể từ thời điểm lập phiếu.

---

## 5. QUY TRÌNH TẢI LÊN & TRÍCH XUẤT HÓA ĐƠN ĐIỆN TỬ (OCR FLOW)

```mermaid
sequenceDiagram
    autonumber
    actor User as Nhân viên lập phiếu
    participant FE as Frontend Client
    participant API as Attachment Service
    participant S3 as Secure Object Storage
    participant OCR as XML/OCR Ingestion Engine

    User->>FE: Kéo thả file XML/PDF Hóa đơn điện tử
    FE->>API: Gửi multipart/form-data
    API->>API: Kiểm tra định dạng & Tính toán SHA-256 Hash
    API->>S3: Lưu trữ tệp tin nhị phân an toàn
    API->>OCR: Kích hoạt bộ bóc tách dữ liệu Hóa đơn
    OCR-->>API: Trả về: MST, Số HĐ, Ngày HĐ, Tiền hàng, Tiền thuế
    API-->>FE: Trả về AttachmentId + Thông tin Hóa đơn tự trích xuất
    FE->>User: Tự động điền các trường Số tiền, Thuế VAT vào Form
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Admin | Kế toán trưởng | Người tạo phiếu | Người duyệt | Người xem |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Tải lên tệp tin mới | ✅ | ✅ | ✅ | ❌ | ❌ |
| Xóa tệp tin (khi ở trạng thái Draft) | ✅ | ✅ | ✅ (Của mình) | ❌ | ❌ |
| Xem / Tải về tệp đính kèm | ✅ | ✅ | ✅ | ✅ | ✅ (Nếu có quyền xem phiếu) |
| Xóa tệp tin (khi phiếu ĐÃ DUYỆT) | ❌ | ❌ | ❌ | ❌ | ❌ (Cấm Tuyệt Đối) |
| Xuất trọn bộ hồ sơ chứng từ (Zip) | ✅ | ✅ | ✅ | ✅ | ❌ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Hóa đơn điện tử định dạng XML bị lỗi cấu trúc hoặc sai chuẩn TCT:**
   - Hệ thống tự động chuyển sang phương án dự phòng: Đọc tệp PDF đi kèm bằng OCR hoặc thông báo người dùng nhập tay các chỉ số cốt lõi.
2. **Đường dẫn tải tệp (Signed URL) bị rò rỉ ra ngoài:**
   - Các đường link tải file chỉ có hiệu lực tối đa 15 phút (`expiresIn = 900s`). Sau thời gian này, link tự động vô giá trị.
3. **Mất kết nối hạ tầng lưu trữ Object Storage:**
   - Attachment Service áp dụng cơ chế Retry và Fallback sang vùng nhớ đệm cục bộ (Local Staging) trước khi đồng bộ lại khi S3 khả dụng.
