# Request: Đặc tả Yêu cầu Nghiệp vụ (BRD - Business Requirements Document)

## 1. Tổng quan Nghiệp vụ (Business Overview)
- **Mục tiêu module:** Quản lý toàn bộ cổng tiếp nhận và phê duyệt chủ trương mua sắm, đề xuất dịch vụ hoặc trang thiết bị nội bộ của doanh nghiệp. Đề xuất mua sắm là bước đi trước (Pre-commitment), đóng vai trò quan trọng trong việc xin chủ trương và **tạm giữ ngân sách trước (Budget Reservation)** để đảm bảo khi phát sinh thanh toán thật (`Payment`) luôn có đủ tiền chi trả.
- **Phạm vi áp dụng:** Toàn bộ nhân viên, các phòng ban phát sinh nhu cầu mua sắm và liên kết chặt chẽ với bộ phận Thu mua (Purchasing), Kế toán, Ngân sách và Thanh toán.
- **Chủ sở hữu nghiệp vụ:** Trưởng phòng Thu mua, Kế toán trưởng, Giám đốc Vận hành (COO/CFO).

---

## 2. Các Tác nhân & Quyền hạn (Actors & Permissions)

| Tác nhân (Actor) | Vai trò trong hệ thống | Quyền hạn chính (Key Permissions) |
| :--- | :--- | :--- |
| **Requester (Người lập đề xuất)** | Nhân viên phát sinh nhu cầu | Tạo phiếu đề xuất mua sắm (từ danh mục `Product` hoặc nhập tự do), áp dụng mẫu định kỳ (`RequestTemplate`), gửi duyệt |
| **Department Head (Trưởng phòng)** | Phê duyệt chủ trương | Đánh giá tính cần thiết của nhu cầu mua sắm đối với hoạt động của phòng ban |
| **Purchaser (Cán bộ Thu mua)** | Khảo sát giá & Chọn NCC | Tiếp nhận đề xuất đã duyệt chủ trương, khảo sát bảng báo giá 3 nhà cung cấp, đàm phán hợp đồng |
| **Accountant (Kế toán)** | Kiểm soát ngân sách | Kiểm tra mã chi phí, xác định kỳ ngân sách (`BudgetPeriod`), kích hoạt cơ chế tạm giữ ngân sách (`TotalReserved`) |
| **CFO / Director** | Phê duyệt ngân sách mua sắm | Phê duyệt các gói mua sắm lớn hoặc hợp đồng mua sắm dài hạn |

---

## 3. Luồng Nghiệp vụ Chuẩn (Purchase Request Flow)

```mermaid
sequenceDiagram
    autonumber
    actor Req as Requester (Người đề xuất)
    actor Head as Trưởng phòng
    actor Pur as Purchaser (Thu mua)
    actor Acc as Accountant (Kế toán)
    participant Sys as Hệ thống (Request + Budget + Workflow)

    Req->>Sys: 1. Tạo Phiếu Đề Xuất (Chọn danh mục sản phẩm/vật tư, số lượng)
    Req->>Sys: 2. Gửi Duyệt
    Sys->>Sys: 3. Khởi tạo Workflow Node
    
    Head->>Sys: 4. Trưởng phòng duyệt chủ trương mua sắm
    Pur->>Sys: 5. Thu mua khảo sát giá, đính kèm 3 báo giá & chọn NCC
    Acc->>Sys: 6. Kế toán kiểm tra & Tạm giữ ngân sách (Budget Reservation)
    
    Note over Sys: Trạng thái Request đổi thành APPROVED (Sẵn sàng tạo Hợp đồng / Thanh toán)
    
    Sys-->>Req: 7. Thông báo Đề xuất mua sắm đã được phê duyệt
    Note over Sys: Sau này khi nhận hàng -> Chuyển giao sang Module Payment để lập đề nghị thanh toán
```

---

## 4. Mẫu Đề Xuất Định Kỳ (Request Templates)
- Hỗ trợ tính năng **`RequestTemplate`** cho các nhu cầu định kỳ hàng tháng (Ví dụ: Văn phòng phẩm, Nước uống, Cà phê, Dịch vụ vệ sinh, Bản quyền phần mềm hàng tháng).
- Nhân viên chỉ cần bấm "Tạo từ Mẫu" $\rightarrow$ Hệ thống tự điền sẵn danh sách hàng hóa và đơn giá định mức.

---

## 5. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
1. **BR-REQ-01 (Tạm giữ Ngân sách Tương lai - Budget Reservation):**
   - Khi một Request được phê duyệt, số tiền `TotalAmount` được đánh dấu là `TotalReserved` trong ngân sách để đảm bảo quỹ không bị phòng ban khác sử dụng mất.
2. **BR-REQ-02 (Kế thừa Dữ liệu sang Thanh toán):**
   - Một phiếu `Payment` loại `CONTRACT_FROM_REQUEST` bắt buộc phải liên kết với `RequestID` hợp lệ đã được duyệt.
3. **BR-REQ-03 (Chính sách Báo giá Cạnh tranh):**
   - Đề xuất mua sắm có giá trị $> 20$ triệu đồng bắt buộc phải đính kèm tối thiểu 2 báo giá so sánh của các nhà cung cấp khác nhau.

---

## 6. Các Trường hợp Ngoại lệ (Edge Cases)
- **EC-REQ-01 (Hủy đề xuất sau khi duyệt):** Nếu không thực hiện mua sắm nữa $\rightarrow$ Kế toán thực hiện Hủy Request $\rightarrow$ Hệ thống tự động giải phóng số tiền đang giữ trong ngân sách về lại trạng thái khả dụng.
