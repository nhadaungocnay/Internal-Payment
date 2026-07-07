# CORE SYSTEM - THIẾT KẾ DATABASE SCHEMA CHI TIẾT
*Dọn dẹp và chuẩn hóa từ hệ thống cũ*

---

## 1. IDENTITY & ACCESS MANAGEMENT (IAM)

### 1.1. `User` (Tài khoản)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| Username | varchar(255) | No | Tên đăng nhập (Email/LDAP) |
| PasswordHash | varchar(255) | No | Mật khẩu (bcrypt) |
| Active | bit | No | Trạng thái hoạt động |
| LastLogin | datetime | Yes | Lần đăng nhập cuối |
| EmployeeID | uniqueidentifier | Yes | FK -> Employee (Module Org) |

### 1.2. `Role` (Nhóm quyền)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| RoleCode | varchar(50) | No | ADMIN, STAFF, ACCOUNTANT |
| RoleName | nvarchar(255) | Yes | Quản trị, Nhân viên, Kế toán |

*(Bảng trung gian `UserRole` - N:N)*

### 1.3. `ModelAccess` (Phân quyền Model)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| RoleID | uniqueidentifier | No | FK -> Role |
| ModelName | varchar(255) | No | Tên Entity (VD: Request, Payment) |
| CanRead | bit | No | Quyền xem |
| CanCreate | bit | No | Quyền tạo |
| CanUpdate | bit | No | Quyền sửa |
| CanDelete | bit | No | Quyền xóa |

---

## 2. NAVIGATION (ĐIỀU HƯỚNG)

### 2.1. `AppMenu` (Thanh thực đơn)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| ParentID | uniqueidentifier | Yes | Cấu trúc Tree |
| Name | nvarchar(255) | No | Tên Menu (VD: "Quản lý Ngân sách") |
| Icon | varchar(50) | Yes | Tên Icon UI |
| RoutePath | varchar(255) | Yes | Đường dẫn URL Frontend |
| Sequence | int | No | Thứ tự sắp xếp |
| RolesAllowed | varchar(500) | Yes | CSV các Role được thấy (VD: ADMIN,ACCOUNTANT) |

---

## 3. SYSTEM SERVICES

### 3.1. `Attachment` (File đính kèm)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| FileName | nvarchar(500) | No | Tên file gốc |
| FileExtension | varchar(20) | Yes | .pdf, .jpg |
| MimeType | varchar(100) | Yes | application/pdf |
| FileSize | int | Yes | Dung lượng (Bytes) |
| StoragePath | varchar(1000) | No | Path trên Disk/S3 |
| ReferenceModel | varchar(255) | Yes | Bảng đính kèm (VD: Request) |
| ReferenceID | uniqueidentifier | Yes | ID của bản ghi đính kèm |
| UploadedBy | uniqueidentifier | No | Người upload |

### 3.2. `Notification` (Thông báo)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| UserID | uniqueidentifier | No | Người nhận |
| Title | nvarchar(500) | No | Tiêu đề |
| Message | nvarchar(max) | Yes | Nội dung |
| IsRead | bit | No | Đã đọc chưa? |
| ActionUrl | varchar(500) | Yes | Link click vào |

### 3.3. `AuditLog` (Nhật ký hệ thống)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| Action | varchar(50) | No | INSERT / UPDATE / DELETE |
| ModelName | varchar(255) | No | Tên Entity |
| RecordID | uniqueidentifier | No | ID bản ghi |
| OldValues | nvarchar(max) | Yes | JSON Dữ liệu cũ |
| NewValues | nvarchar(max) | Yes | JSON Dữ liệu mới |
| UserID | uniqueidentifier | No | Ai làm |

---

## 4. SYSTEM CONFIGURATION & AUTOMATION

### 4.1. `SystemConfig` (Cấu hình)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| ConfigKey | varchar(255) | No | Khóa (UNIQUE) |
| ConfigValue | nvarchar(max) | No | Giá trị |
| DataType | varchar(50) | No | string, number, boolean, json |
| Description | nvarchar(500) | Yes | Giải thích |

### 4.2. `JobSchedule` (Lịch chạy ngầm)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| JobCode | varchar(255) | No | Định danh hàm sẽ chạy |
| JobName | nvarchar(500) | Yes | Mô tả |
| CronExpression | varchar(50) | No | `0 8 * * *` |
| Active | bit | No | Bật/Tắt job |
| LastRun | datetime | Yes | Lần chạy cuối |
| LastStatus | varchar(50) | Yes | SUCCESS / FAILED |

---

## 5. RỦI RO DATABASE
1. **AppMenu Recursive Query:** Nếu Tree menu quá sâu -> Fetch toàn bộ bảng AppMenu vào RAM rồi build tree (Cây menu nhỏ, vài trăm dòng là tối đa).
2. **AuditLog phình to quá nhanh:** Bảng này lưu JSON. Khắc phục: Chỉ Audit các bảng Tài chính (Budget, Transaction, Request). Các bảng cấu hình thì bỏ qua. Partition bảng theo tháng.
3. **Nhiều file rác:** User upload File xong nhưng tắt trình duyệt ko Save Tờ trình (Orphan Attachments). Giải pháp: Background job quét file ko có ReferenceID sau 24h và xóa vật lý.
