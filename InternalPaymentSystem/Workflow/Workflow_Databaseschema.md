# WORKFLOW - THIẾT KẾ DATABASE SCHEMA CHI TIẾT
*Nguồn: databaseschema.md (Schema: Workflow) + 2026-06-17-requirement-approved.md*

---

## 1. BẢNG CỐT LÕI

### 1.1. `Status` (Danh mục trạng thái tổng quát) — *Cập nhật*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK |
| StatusCode | varchar(255) | No | Mã (OPEN, PENDING, APPROVED) |
| StatusName | nvarchar(500) | Yes | Tên trạng thái |
| CategoryID | uuid | Yes | FK → StatusCategory (Nhóm màu) |
| Active | boolean | No | Default: true |

### 1.1b. `StatusCategory` (Nhóm màu trạng thái) — *MỚI v1.5.0*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK (BaseEntity) |
| CategoryCode | varchar(255) | No | Mã nhóm (TODO, IN_PROGRESS, DONE) |
| CategoryName | nvarchar(500) | Yes | Tên nhóm |
| BackgroundColor | varchar(50) | Yes | Mã màu nền (#f0f0f0) |
| BorderColor | varchar(50) | Yes | Mã màu viền |
| TextColor | varchar(50) | Yes | Mã màu chữ |
| Active | boolean | No | Default: true |

### 1.2. `Workflow` (Header quy trình)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK |
| WorkflowCode | varchar(255) | No | Mã quy trình |
| WorkflowName | nvarchar(500) | Yes | Tên quy trình |

### 1.3. `WorkflowStatus` (Trạng thái thuộc quy trình) ⭐ — *Cập nhật*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK |
| WorkflowID | uuid | Yes | FK → Workflow |
| StatusID | uuid | Yes | FK → Status |
| StatusCode | varchar(255) | Yes | Denormalized |
| StatusName | nvarchar(500) | Yes | Denormalized |
| IsInitial | boolean | Yes | TRUE = Trạng thái khởi đầu |
| IsFinal | boolean | Yes | TRUE = Trạng thái kết thúc |
| **PropertiesJSON** | simple-json | Yes | ⭐ Cờ cấu hình Jira-style |

**Ví dụ PropertiesJSON:**
```json
{
  "ui.editable": true,
  "routing.mode": "APPROVAL_TREE",
  "require_attachment": false
}
```

### 1.4. `WorkflowStatusTransition` (Đường nối / Nút bấm) ⭐
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK |
| WorkflowID | uuid | Yes | FK → Workflow |
| FromStatusID | uuid | Yes | FK → WorkflowStatus (Trạng thái nguồn) |
| ToStatusID | uuid | Yes | FK → WorkflowStatus (Trạng thái đích) |
| TransitionName | nvarchar(500) | Yes | Tên nút bấm ("Trình duyệt", "Từ chối") |
| **ScreenCode** | varchar(255) | Yes | Mã Modal tĩnh (REJECT_SCREEN, TAX_SCREEN) |
| **PropertiesJSON** | simple-json | Yes | ⭐ Conditions + Validators + Post-Functions |

**Ví dụ PropertiesJSON (Nested AND/OR):**
```json
{
  "conditions": {
    "operator": "AND",
    "rules": [
      { "code": "BUDGET_AVAILABLE" },
      { "operator": "OR", "rules": [
        { "code": "IS_DEPARTMENT_HEAD" },
        { "code": "IS_DIRECTOR" }
      ]}
    ]
  },
  "validators": [
    { "code": "VALIDATE_ATTACHMENT", "errorMessage": "Thiếu hóa đơn" }
  ],
  "postFunctions": [
    { "code": "SCRIPT_RESERVE_BUDGET", "order": 1 },
    { "code": "SCRIPT_SEND_NOTIFICATION", "order": 2 }
  ],
  "screenCode": "REJECT_SCREEN"
}
```

### 1.5. `WorkflowHistory` (Lịch sử - Immutable) — *Cập nhật v2.0.0*
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| id | uuid | No | PK |
| TransactionID | uuid | Yes | FK → Transaction |
| TransitionID | uuid | Yes | FK → WorkflowStatusTransition (*không tạo FK cứng*) |
| FromStatusID | uuid | Yes | FK → WorkflowStatus (*không tạo FK cứng*) |
| ToStatusID | uuid | Yes | FK → WorkflowStatus (*không tạo FK cứng*) |
| TransitionName | nvarchar(500) | Yes | **Snapshot** tên Transition tại thời điểm thực hiện |
| FromStatusName | nvarchar(500) | Yes | **Snapshot** tên trạng thái nguồn |
| ToStatusName | nvarchar(500) | Yes | **Snapshot** tên trạng thái đích |
| Comment | nvarchar(2000) | Yes | Ghi chú người duyệt |
| CreatedBy | varchar(255) | Yes | Người thao tác |
| CreatedAt | datetime | Yes | Thời điểm |

**Lưu ý v2.0.0:** Đã thêm 3 cột Snapshot (`TransitionName`, `FromStatusName`, `ToStatusName`) để giữ lại tên tại thời điểm chuyển trạng thái, tránh mất dữ liệu khi Admin đổi tên/xóa Transition. FK `TransitionID`, `FromStatusID`, `ToStatusID` dùng `createForeignKeyConstraints: false` để tránh lỗi cascade.

### 1.6. `WorkflowScriptRegistry` (Kho mã JS/TS động) ⭐
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| ScriptCode | varchar(255) | No | Mã script (RESERVE_BUDGET) |
| ScriptName | nvarchar(500) | Yes | Tên mô tả |
| ScriptType | varchar(50) | Yes | `CONDITION` / `VALIDATOR` / `POST_FUNCTION` |
| ScriptContent | nvarchar(max) | Yes | Nội dung mã JS/TS |
| Active | bit | No | 1: Hoạt động |

### 1.7. `WorkflowPropertyDictionary` (Từ điển Properties)
| Column | Type | Nullable | Mô tả |
|---|---|---|---|
| PrimaryKey | uniqueidentifier | No | ID |
| PropertyKey | varchar(255) | No | Tên cờ (ui.editable, routing.mode) |
| DataType | varchar(50) | Yes | `boolean` / `string` / `number` |
| Description | nvarchar(500) | Yes | Mô tả |
| DefaultValue | nvarchar(500) | Yes | Giá trị mặc định |

---

## 2. INDEX STRATEGY
```sql
CREATE INDEX IX_WorkflowStatus_Lookup ON WorkflowStatus (WorkflowID, StatusID);
CREATE INDEX IX_WorkflowTransition_Route ON WorkflowStatusTransition (WorkflowID, FromStatusID) INCLUDE (ToStatusID, ScreenCode);
CREATE INDEX IX_WorkflowHistory_Audit ON WorkflowHistory (TransactionID, CreatedAt DESC);
```

---

## 3. RỦI RO DATABASE
1. 🔴 **PropertiesJSON corrupt:** JSON lỗi syntax → Workflow bị kẹt. Khắc phục: Backend validate JSON schema (AJV/Zod) trước khi lưu.
2. 🔴 **ScriptContent chứa mã độc:** Khắc phục: isolated-vm sandbox + Timeout 5s + Giới hạn 8MB RAM.
3. ⚠️ **WorkflowHistory phình to:** Immutable, chỉ INSERT → Table Partitioning theo tháng/năm.
