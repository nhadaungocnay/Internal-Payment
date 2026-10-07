# 📄 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ (BRD) - MODULE PRODUCT (QUẢN LÝ DANH MỤC HÀNG HÓA & DỊCH VỤ)

---

## 1. TỔNG QUAN VÀ MỤC TIÊU NGHIỆP VỤ

Module **Product** cung cấp danh mục Master Data chuẩn hóa về toàn bộ Hàng hóa, Vật tư, Trang thiết bị và Dịch vụ được phép mua sắm, thanh toán hoặc sử dụng trong doanh nghiệp. Module này là nền tảng cho việc lập Đề xuất mua sắm (`Request`), Đơn đặt hàng (`PurchaseOrder`), Hợp đồng và Đề nghị thanh toán (`Payment`).

### Mục tiêu cốt lõi:
1. **Chuẩn hóa Danh mục Sản phẩm/Dịch vụ 3 Cấp:** Phân loại khoa học theo cấu trúc: Nhóm chính (`ProductCategory`) $\rightarrow$ Nhóm phụ (`ProductSubCategory`) $\rightarrow$ Hàng hóa/Dịch vụ chi tiết (`Product`).
2. **Quản lý Đa Đơn vị tính & Tỷ lệ Quy đổi (Multi-Unit & Conversion):** Hỗ trợ đơn vị tính chuẩn (Base Unit) và đơn vị tính phụ (vd: Thùng, Hộp, Cuộn, Ram, Chiếc, Giờ dịch vụ) kèm hệ số quy đổi chính xác.
3. **Kiểm soát Đơn giá Trần & Giá Tham chiếu (Price Ceiling & Reference Cost):** Thiết lập mức giá tham chiếu chuẩn thị trường hoặc đơn giá trúng thầu để cảnh báo khi Đề xuất mua sắm có đơn giá cao bất thường.
4. **Tích hợp Mã Khoản mục Chi phí (Expense Mapping):** Tự động liên kết mỗi loại hàng hóa/dịch vụ với Mã Chi phí kế toán tương ứng (`ExpenseSubCategory`), giảm thiểu sai sót khi nhân viên lập đề xuất.

---

## 2. CÁC TÁC NHÂN HỆ THỐNG (ACTORS & ROLES)

| Tác nhân | Quyền hạn & Trách nhiệm |
| :--- | :--- |
| **Trưởng phòng Mua sắm (Purchasing Manager)** | Phê duyệt danh mục hàng hóa/dịch vụ mới, định nghĩa thông số kỹ thuật chuẩn, quy định giá trần và nhà cung cấp ưu tiên. |
| **Chuyên viên Mua sắm / Kho vận** | Khởi tạo, cập nhật mã hàng hóa (`Product`), thiết lập đơn vị tính quy đổi (`ProductUnit`), định nghĩa mã vạch/mã SKU và nhà cung cấp tham chiếu. |
| **Kế toán Quản trị / Vật tư** | Ràng buộc mã hàng với Tài khoản Kế toán kho (TK 152, 153, 156, 242, 211) hoặc Chi phí trực tiếp (TK 642, 641). |
| **Nhân viên lập Đề xuất (Requester)** | Tìm kiếm, chọn lựa sản phẩm/dịch vụ từ danh mục chuẩn khi tạo Phiếu yêu cầu mua sắm (`Request`). |

---

## 3. CẤU TRÚC PHÂN CẤP SẢN PHẨM & ĐƠN VỊ TÍNH (TAXONOMY & UNITS)

```mermaid
graph TD
    A[Nhóm Cấp 1: ProductCategory - Vd: Thiết bị CNTT] --> B1[Nhóm Cấp 2: ProductSubCategory - Máy tính xách tay]
    A --> B2[Nhóm Cấp 2: ProductSubCategory - Màn hình & Phụ kiện]
    
    B1 --> C1[Sản phẩm: Laptop Dell Latitude 5430 i7]
    B1 --> C2[Sản phẩm: Macbook Pro 14 M3 16GB]
    
    subgraph "Thuộc tính Chi tiết Sản phẩm"
        C1 --> D1[Mã SKU: HW-LT-DELL-5430]
        C1 --> D2[Đơn vị tính cơ sở: Chiếc]
        C1 --> D3[Đơn giá trần: 22,000,000 VND]
        C1 --> D4[Expense Mapping: TK 242 - CCDC Chờ phân bổ]
        C1 --> D5[Tỷ lệ Quy đổi: 1 Thùng = 5 Chiếc]
    end
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (BUSINESS RULES)

### BR-PRD-01: Quy tắc Đặt Mã Sản Phẩm Duy Nhất (Unique SKU)
- Mỗi sản phẩm/dịch vụ phải có một mã `code` (hoặc `sku`) duy nhất trên toàn hệ thống Workspace.
- Mã được tự động chuẩn hóa: Tiền tố nhóm + Phân loại + Mã số tự tăng (VD: `VPP-GIAY-A4-IK`, `IT-MON-DELL-24`).

### BR-PRD-02: Quy chuẩn Đơn vị tính và Hệ số Quy đổi
- Mỗi sản phẩm bắt buộc phải có một Đơn vị tính cơ bản (`baseUnit` từ bảng `Unit`).
- Nếu sản phẩm có các đơn vị tính phụ (`ProductUnit`), hệ số quy đổi `conversionRate` phải lớn hơn 0 và được tính theo công thức:
  $$\text{Số lượng ĐVT Cơ bản} = \text{Số lượng ĐVT Phụ} \times \text{conversionRate}$$
  *(Ví dụ: 1 Thùng giấy A4 có `conversionRate = 5` Ram $\rightarrow$ Đặt mua 2 Thùng tương đương 10 Ram giấy).*

### BR-PRD-03: Cảnh Báo Vượt Giá Trần Mua Sắm (Ceiling Price Warning)
- Khi nhân viên lập đề xuất mua sắm (`RequestDetail`), nếu đơn giá đề xuất vượt quá `maxPrice` (hoặc `referencePrice * 1.15`), hệ thống tự động:
  1. Hiển thị cảnh báo màu cam kèm lý do biến động giá thị trường.
  2. Bắt buộc người đề xuất nhập giải trình nguyên nhân chênh lệch giá.
  3. Tự động thêm Trưởng phòng Mua sắm vào luồng phê duyệt đặc biệt.

### BR-PRD-04: Tính Toàn Vẹn Lịch Sử (No Hard Deletes)
- Không cho phép xóa sản phẩm nếu đã từng xuất hiện trong bất kỳ Phiếu yêu cầu mua sắm (`Request`), Đơn đặt hàng, hoặc Hóa đơn thanh toán (`Payment`).
- Để ngừng cung cấp, quản trị viên chuyển cờ `isActive = false`. Sản phẩm sẽ không xuất hiện trong danh sách tìm kiếm của người dùng mới nhưng dữ liệu thống kê cũ vẫn nguyên vẹn.

---

## 5. QUY TRÌNH QUẢN LÝ DANH MỤC & SỬ DỤNG TRONG GIAO DỊCH

```mermaid
sequenceDiagram
    autonumber
    actor PUR as Chuyên viên Mua sắm
    actor KT as Kế toán Quản trị
    actor REQ as Nhân viên tạo đề xuất
    participant PRD as Product Service
    participant DB as PostgreSQL Database
    participant REQ_MOD as Request Module

    PUR->>PRD: Tạo mới Danh mục (Category -> SubCategory -> Product)
    KT->>PRD: Gán Mã Khoản mục chi phí (Expense Mapping) & Đơn vị tính quy đổi
    PRD->>DB: Lưu trữ thông tin sản phẩm và thiết lập giá trần
    
    REQ->>REQ_MOD: Tạo mới Phiếu Mua sắm (Tìm kiếm theo tên / SKU)
    REQ_MOD->>PRD: Lấy danh sách sản phẩm Active + Giá tham chiếu
    REQ->>REQ_MOD: Nhập số lượng và đơn giá thực tế từ báo giá
    
    alt Đơn giá <= Giá trần
        REQ_MOD-->>REQ: Ghi nhận hợp lệ, chuyển bước duyệt chuẩn
    else Đơn giá > Giá trần
        REQ_MOD-->>REQ: Yêu cầu đính kèm Biên bản giải trình biến động giá
    end
```

---

## 6. MA TRẬN PHÂN QUYỀN (RBAC MATRIX)

| Chức năng | Admin / CFO | Trưởng phòng Mua sắm | Chuyên viên Mua sắm | Kế toán Kho | Nhân viên thường |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Xem danh mục Hàng hóa/Dịch vụ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Tạo mới / Chỉnh sửa Sản phẩm | ✅ | ✅ | ✅ | ❌ | ❌ |
| Phê duyệt Đơn giá trần / Giá chuẩn | ✅ | ✅ | ❌ | ❌ | ❌ |
| Thiết lập Đơn vị tính quy đổi | ✅ | ✅ | ✅ | ✅ | ❌ |
| Khóa / Mở khóa sản phẩm (`isActive`) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Gán tài khoản Kế toán kho | ✅ | ❌ | ❌ | ✅ | ❌ |

---

## 7. CÁC TÌNH HUỐNG NGOẠI LỆ & XỬ LÝ LỖI (EDGE CASES)

1. **Sản phẩm mua ngoài chưa có trong danh mục chuẩn:**
   - Hệ thống cho phép người đề xuất tạo "Yêu cầu thêm mặt hàng mới" (`Ad-hoc Product Request`) để phòng Mua sắm kiểm duyệt và bổ sung vào danh mục trước khi phát hành Đơn hàng chính thức.
2. **Quy đổi đơn vị tính có phần thập phân:**
   - Hỗ trợ độ chính xác lên đến 4 chữ số thập phân cho các mặt hàng dạng lỏng, hóa chất, kim loại (vd: kg, lít, mét vuông).
3. **Thay đổi thông số kỹ thuật hoặc mã SKU:**
   - Các giao dịch mua sắm cũ giữ nguyên snapshot dữ liệu sản phẩm tại thời điểm tạo đơn (`denormalized productName, unit, priceSnapshot`).
