# BÓC TÁCH KIẾN TRÚC: QUAN HỆ GIỮA CHỨNG TỪ (DOCUMENT) VÀ LOẠI GIAO DỊCH (TRANSACTION TYPE)
*Tác giả: Systems Architect*

Câu hỏi của sếp rất tinh tế: *"Trong 1 bảng (ví dụ `BudgetChange` hoặc `Request`) có thể chứa 2-3 loại `TransactionType` không? Và nó liên kết như thế nào?"*

Câu trả lời là: **HOÀN TOÀN CÓ, VÀ ĐÂY CHÍNH LÀ SỰ LỢI HẠI CỦA THIẾT KẾ NÀY.**

Dưới đây là phân tích chi tiết về cơ chế hoạt động và **một điểm cần điều chỉnh (Cắt bỏ cột thừa)** để kiến trúc hoàn hảo 100%.

---

## 1. MỘT BẢNG CHỨNG TỪ ĐẠI DIỆN CHO NHIỀU LOẠI GIAO DỊCH

Thiết kế hiện tại cho phép 1 bảng vật lý (VD: `Request`) chứa dữ liệu của N nhiều loại `TransactionType` khác nhau. 

**Ví dụ thực tế:**
Sếp có 3 quy trình mua sắm khác nhau trong công ty:
1. `TransactionType A`: Mua sắm Tài sản cố định (CAPEX) -> Cần Giám đốc duyệt.
2. `TransactionType B`: Mua sắm Văn phòng phẩm (OPEX) -> Chỉ cần Trưởng phòng duyệt.
3. `TransactionType C`: Yêu cầu đi công tác (Travel) -> Cần HR duyệt.

**Cách hệ thống lưu trữ:**
Cả 3 loại này đều có form nhập liệu giống hệt nhau (gồm Lý do, Tổng tiền, Bảng chi tiết món hàng). Do đó, chúng ta KHÔNG TẠO 3 BẢNG DB KHÁC NHAU. 
- Cả 3 loại đều `INSERT` vào duy nhất bảng `Request`.
- Nhưng khi tạo Node bên bảng `Transaction`, hệ thống sẽ gắn `TransactionTypeID` tương ứng (A, B, hoặc C).
- Dựa vào `TransactionTypeID` này, hệ thống sẽ tự động map ra Workflow tương ứng (CAPEX thì gọi Workflow Giám đốc, OPEX thì gọi Workflow Trưởng phòng).

**Tương tự với bảng `BudgetChange`:**
Sếp có thể dùng chung bảng `BudgetChange` cho 2 loại:
- Loại 1: "Điều chỉnh Kế hoạch" (Không tác động tiền thật).
- Loại 2: "Điều chỉnh Ngân sách" (Cấp thêm tiền thật vào quỹ).
Khác biệt duy nhất nằm ở `TransactionTypeID` gắn vào Node.

---

## 2. ĐIỂM CẦN ĐIỀU CHỈNH GẤP (REFACTORING)

Khi nhìn lại Model Schema sau quyết định "Tập trung hóa Workflow & Status" vừa nãy, BA & Architect phát hiện ra một sự **dư thừa dữ liệu (Redundancy)** nghiêm trọng cần cắt bỏ ngay:

**Vấn đề (Sự dư thừa):**
Hiện tại, cụm 3 cột: `TransactionTypeID`, `TransactionTypeCode`, `TransactionTypeName` đang nằm ở **CẢ 2 NƠI**:
- Nằm ở bảng trung tâm `Transaction`
- Nằm lặp lại ở cả 6 bảng chứng từ (`Request`, `Payment`, `Advance`, `Purchase`, `BudgetTransfer`, `BudgetChange`).

**Tại sao phải cắt bỏ?**
Vì quan hệ giữa `Transaction` (Node) và `Request` (Document) là **1-1** (Mỗi tờ trình chỉ có 1 Node đại diện). Do đó, việc lưu loại giao dịch ở cả 2 bảng là vi phạm chuẩn Chuẩn hóa dữ liệu (Normalization). Nếu lỡ Update tên loại giao dịch ở 1 bảng mà quên update bảng kia sẽ gây lỗi dữ liệu.

### ĐỀ XUẤT ĐIỀU CHỈNH KIẾN TRÚC CUỐI CÙNG:

Tiếp nối chiến dịch "Làm sạch Database", chúng ta sẽ thực hiện nhát cắt thứ 2:

**1. Gọt sạch 6 bảng chứng từ (`Request`, `Payment`, `Advance`...):**
- XÓA cụm Status (`StatusID`, `StatusCode`, `StatusName`).
- XÓA cụm Workflow (`WorkflowID`, `WorkflowCode`, `WorkflowName`).
- XÓA cụm TransactionType (`TransactionTypeID`, `TransactionTypeCode`, `TransactionTypeName`).
- *Kết quả:* Bảng chứng từ bây giờ thuần khiết 100% là dữ liệu form nhập liệu. Điểm nối duy nhất với hệ thống là cột `TransactionID` (Khóa ngoại trỏ về Node).

**2. Gom tất cả "Não bộ" về bảng `Transaction`:**
Bảng `Transaction` giờ đây sẽ chứa đủ bộ quyền lực:
- `TransactionSEQ` (Mã số)
- `Title` (Trích yếu - Để Search)
- `SearchVector` (Để Full-Text Search)
- `TransactionTypeID` (Phân loại giao dịch)
- `StatusID` (Trạng thái hiện tại)
- `WorkflowID` (Quy trình đang chạy)
- `ReferenceID` (Trỏ ngược về ID của bảng chứng từ gốc)

**Tóm lại:** 
Sếp đã nhìn đúng trọng tâm! Việc 1 bảng chứng từ phục vụ nhiều loại TransactionType là tính năng cốt lõi (Polymorphism) giúp hệ thống mở rộng vô hạn. Để tính năng này hoàn hảo, ta chỉ cần **gọt bỏ cột TransactionType thừa** ở bảng chứng từ, đưa hết trọng trách phân loại về cho bảng `Transaction` là xong!

---

## 3. CƠ CHẾ ĐIỀU HƯỚNG DỮ LIỆU VÀ UX/UI (DATA ROUTING)

Bài toán: *Làm sao UI biết lúc nào thì hiển thị loại chứng từ nào cho User chọn? (Ví dụ: Vào phân hệ Request thì chỉ hiện CAPEX, OPEX, Travel mà không hiện Thanh toán).*

Giải pháp kiến trúc: Sử dụng **API-Driven Routing** kết hợp với bảng `TransactionTypeCategory` làm "Biển chỉ đường".

### Bước 1: Admin cấu hình (Data Foundation)
1. Admin tạo 1 Nhóm trong bảng `TransactionTypeCategory` với `CategoryCode = 'REQUEST'` (Mã này fix cứng trên Frontend để làm mỏ neo).
2. Admin tạo 3 Loại giao dịch (`TransactionType`): CAPEX, OPEX, Travel và trỏ khóa ngoại `CategoryID` về nhóm `REQUEST` vừa tạo.

### Bước 2: User thao tác trên UI (Frontend)
1. User truy cập phân hệ "Quản lý Tờ trình" trên web/app (route `/requests`).
2. Khi user bấm nút **"Create"**, Frontend sẽ tự động gọi API: 
   `GET /api/v1/transaction-types?categoryCode=REQUEST`
3. Backend query Database và chỉ trả về đúng 3 loại (CAPEX, OPEX, Travel). Không lấy các loại Thanh toán hay Tạm ứng vì khác mã Category.
4. Giao diện (UI) nhận dữ liệu và render động ra màn hình chọn (Radio button / Modal) cho user lựa chọn.

### Bước 3: Lưu trữ (Backend)
1. User chọn "Mua sắm Văn phòng phẩm" (Giả sử ID = `02`), điền form và bấm Submit.
2. Frontend đóng gói dữ liệu form kèm theo mã `transactionTypeId: "02"` gửi xuống API `POST /api/v1/requests`.
3. Backend (`RequestController`) thực hiện:
   - **Validate an toàn:** Kiểm tra xem `transactionTypeId = 02` có thực sự thuộc nhóm `REQUEST` hay không (Chống hack truyền sai ID).
   - Tạo Node mới trong bảng `Transaction` với `TransactionTypeID = 02`. Hệ thống tự động sinh `TransactionSEQ`.
   - Lưu chi tiết dữ liệu form vào bảng `Request` (Cắm Khóa ngoại `TransactionID` trỏ ngược về Node vừa tạo).
   - Kích hoạt quy trình duyệt (Workflow) tương ứng được cấu hình sẵn trong mã `02`.

**Sự lợi hại của kiến trúc (Dynamic Extensibility):**
Nếu tương lai sếp muốn bổ sung thêm loại Tờ trình "Thuê xe ngoài", sếp KHÔNG CẦN DEV SỬA CODE FRONTEND. Chỉ cần vào giao diện Admin, tạo 1 Type mới và gán vào nhóm `REQUEST`. Lần sau user bấm "Create", màn hình sẽ tự động hiển thị thêm tùy chọn thứ 4. Hệ thống hoàn toàn Data-Driven!
