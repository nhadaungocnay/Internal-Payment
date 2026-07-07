---
name: cross-rdbms-audit
description: >
  Kỹ năng rà soát tính tương thích đa cơ sở dữ liệu (Cross-RDBMS Compatibility Audit).
  Tự động kích hoạt khi người dùng yêu cầu [CHECK] kết hợp với ngữ cảnh liên quan đến
  "RDBMS", "database", "đa cơ sở dữ liệu", "PostgreSQL", "MySQL", "MSSQL", "SQLite",
  hoặc "tương thích đa DB".
---

# Kỹ năng rà soát tương thích đa Cơ sở dữ liệu (Cross-RDBMS Audit)

## Mục tiêu

Quét toàn bộ codebase (tập trung vào `backend/src/`) để phát hiện các điểm code không tương thích giữa các hệ quản trị CSDL: **PostgreSQL, MySQL/MariaDB, MSSQL, SQLite, Oracle**. Xuất báo cáo phân loại theo mức độ nghiêm trọng.

## Tiên quyết

- **GitNexus Index** phải được cập nhật trước khi bắt đầu:
  ```bash
  node .gitnexus/run.cjs analyze
  ```
  Nếu lỗi → **BẮT BUỘC thông báo người dùng**, không được tự ý bỏ qua.

---

## Quy trình thực hiện (5 bước)

### Bước 1: Chạy GitNexus Analyze
```bash
node .gitnexus/run.cjs analyze
```
Xác nhận index đã fresh. Sử dụng `query` và `context` để nắm luồng thực thi nếu cần.

### Bước 2: Quét 9 hạng mục kiểm tra

Chạy grep/search lần lượt cho **từng hạng mục** dưới đây. Thu thập tất cả kết quả dương tính.

---

#### HM-1: Raw SQL Queries (`.query()`)

**Grep pattern:** `\.query\(` trong `backend/src/` (chỉ file `*.ts`, loại trừ `node_modules`)

**Kiểm tra từng kết quả:**
- **Parameter binding:** `?` chỉ hoạt động trên MySQL/SQLite. PostgreSQL yêu cầu `$1`, MSSQL yêu cầu `@0`.
- **Identifier quoting:** `"col"` (PG/MSSQL standard) vs `` `col` `` (MySQL). Double-quote trên MySQL mặc định bị hiểu thành string literal.
- **Vendor-specific DDL:** `DISABLE TRIGGER ALL` (PG), `NOCHECK CONSTRAINT` (MSSQL), `PRAGMA` (SQLite), `SET FOREIGN_KEY_CHECKS` (MySQL) — Các lệnh này phải nằm trong block `if (dbType === ...)`.

**Mức mặc định:** CRITICAL nếu nằm trong business logic service, MEDIUM nếu trong seed/migration scripts đã có dialect branching.

**Chuẩn:** Thay raw SQL bằng TypeORM Repository/QueryBuilder API. Nếu bắt buộc dùng raw SQL, phải có dialect branching.

---

#### HM-2: Vendor-Specific SQL Operators

**Grep patterns:**
- `ILIKE` — PostgreSQL-only
- `REGEXP` — PG + MySQL only
- `TOP \d+` — MSSQL-only (thay vì LIMIT)
- `FETCH NEXT` — MSSQL-only

**Bảng tương thích:**

| Operator | PG | MySQL | MSSQL | SQLite |
|----------|:---:|:-----:|:-----:|:------:|
| `ILIKE` | ✅ | ❌ | ❌ | ❌ |
| `REGEXP` | ✅ | ✅ | ❌ | ❌ |
| `LIMIT/OFFSET` | ✅ | ✅ | ❌ | ✅ |
| `TOP n` | ❌ | ❌ | ✅ | ❌ |

**Chuẩn thay thế:**
- `ILIKE` → `LOWER(col) LIKE LOWER(:param)` hoặc TypeORM `ILike()` operator
- `LIMIT/OFFSET` → Dùng TypeORM `.take()` / `.skip()` (tự xử lý dialect)

---

#### HM-3: Boolean Handling

**Grep patterns:** Tìm trong `.andWhere()`, `.where()`, `.orWhere()`:
- `= 1'` hoặc `= 0'` (hardcoded integer cho boolean)
- `= true'` hoặc `= false'` (hardcoded literal)

**Bảng tương thích:**

| Cách viết | PG | MySQL | MSSQL | SQLite |
|-----------|:---:|:-----:|:-----:|:------:|
| `col = 1` | ❌ | ✅ | ✅ | ✅ |
| `col = true` | ✅ | ❌ | ❌ | ❌ |
| `col = :param`, `{param: true}` | ✅ | ✅ | ✅ | ✅ |

**Chuẩn:** **LUÔN** dùng parameter binding `{ active: true }` — TypeORM tự convert sang đúng giá trị cho từng dialect.

---

#### HM-4: UUID Handling

**Grep pattern:** `type: 'uuid'` trong entities + tìm mọi nơi gán giá trị vào cột UUID.

**Kiểm tra:**
- Có gán giá trị non-UUID? (ví dụ: `'Unknown'`, `''`, `null` cho cột NOT NULL)
- PG: `invalid input syntax for type uuid` nếu gán chuỗi không phải UUID
- MSSQL: `Conversion failed when converting from a character string to uniqueidentifier`
- MySQL/SQLite: Lọt lưới vì uuid chỉ là `varchar(36)`

**Chuẩn:**
- Fallback UUID phải là zero-uuid: `'00000000-0000-0000-0000-000000000000'`
- Kiểm tra đặc biệt trong Subscribers (`afterInsert`, `afterUpdate`, `afterRemove`) — `event.entity?.id` có thể undefined

---

#### HM-5: Column Type Mapping

**Grep pattern:** `@Column\(\{.*type:` trong `backend/src/entities/`

**Bảng tra cứu quan trọng:**

| TypeORM Type | PG | MySQL | MSSQL | SQLite | Đánh giá |
|-------------|:---:|:-----:|:-----:|:------:|:--------:|
| `'uuid'` | `uuid` | `varchar(36)` | `uniqueidentifier` | `varchar(36)` | ✅ Safe |
| `'json'` | `json` | `json` | `nvarchar(MAX)` | `text` | ⚠️ Rủi ro trên MSSQL |
| `'jsonb'` | `jsonb` | ❌ | ❌ | ❌ | ❌ PG-only |
| `'simple-json'` | `text` | `text` | `nvarchar(MAX)` | `text` | ✅ Safest |
| `'boolean'` | `boolean` | `tinyint(1)` | `bit` | `integer` | ✅ Safe |
| `'text'` | `text` | `text` | `nvarchar(MAX)` | `text` | ✅ Safe |
| `'decimal'` | `numeric` | `decimal` | `decimal` | `REAL` | ✅ Safe |
| `'numeric'` | `numeric` | `decimal` | `numeric` | `REAL` | ✅ Safe |
| `'date'` | `date` | `date` | `date` | `text` | ✅ Safe |
| `'int'` | `int4` | `int` | `int` | `integer` | ✅ Safe |
| `'varchar'` | `varchar` | `varchar` | `nvarchar` | `text` | ✅ Safe |

**Lưu ý đặc biệt:**
- `type: 'json'` → Nên đổi sang `type: 'simple-json'` nếu muốn cross-DB
- Kiểm tra `decimal` vs `numeric` xem có dùng lẫn lộn không (gây khó maintain dù không lỗi runtime)

---

#### HM-6: Subscriber & Event Handling

**Grep pattern:** `@EventSubscriber()`, `afterInsert`, `afterUpdate`, `afterRemove`

**Kiểm tra:**
- `event.entity` → **có thể undefined** khi dùng `UpdateQueryBuilder.execute()` hoặc `QueryBuilder.update().execute()`
- `event.databaseEntity` → **có thể undefined** khi dùng `InsertQueryBuilder`
- `event.entityId` → **có thể undefined** trong bulk operations
- **Mọi giá trị** gán vào DB trong subscriber **PHẢI** qua null-check đầy đủ

**Nguyên tắc an toàn:**
```typescript
// ❌ WRONG
log.RecordID = event.entity?.id || 'Unknown';

// ✅ CORRECT
log.RecordID = event.entity?.id 
  || event.databaseEntity?.id 
  || '00000000-0000-0000-0000-000000000000';
```

---

#### HM-7: Date/Time Functions

**Grep patterns:** `NOW()`, `CURRENT_DATE`, `GETDATE()`, `datetime()`, `CURRENT_TIMESTAMP`, `SYSDATE`

**Bảng tương thích:**

| Function | PG | MySQL | MSSQL | SQLite |
|----------|:---:|:-----:|:-----:|:------:|
| `NOW()` | ✅ | ✅ | ❌ | ❌ |
| `GETDATE()` | ❌ | ❌ | ✅ | ❌ |
| `CURRENT_TIMESTAMP` | ✅ | ✅ | ✅ | ✅ |
| `CURRENT_DATE` | ✅ | ✅ | ❌ | ✅ |

**Chuẩn:**
- Dùng TypeORM `@CreateDateColumn()` / `@UpdateDateColumn()` cho auto-timestamp
- Nếu cần raw SQL, dùng `CURRENT_TIMESTAMP` (SQL standard)

---

#### HM-8: String Functions

**Grep patterns:** `CONCAT(`, `||`, `SUBSTRING(`, `LENGTH(`, `LEN(`, `CHARINDEX(`, `POSITION(`

**Bảng tương thích:**

| Function | PG | MySQL | MSSQL | SQLite |
|----------|:---:|:-----:|:-----:|:------:|
| `\|\|` (concat) | ✅ | ❌ | ❌ | ✅ |
| `CONCAT()` | ✅ | ✅ | ✅ | ❌ |
| `LENGTH()` | ✅ | ✅ | ❌ (`LEN()`) | ✅ |
| `SUBSTRING()` | ✅ | ✅ | ✅ | ✅ |
| `POSITION()` | ✅ | ❌ (`LOCATE()`) | ❌ (`CHARINDEX()`) | ❌ |

**Chuẩn:** Tránh dùng string functions trong raw SQL. Ưu tiên xử lý ở application layer (TypeScript).

---

#### HM-9: Default Values trong Entity

**Grep pattern:** `default:` trong `@Column()` decorators

**Kiểm tra:**
- Default date dạng string (`'2099-12-31'`) — PG OK, MSSQL có thể yêu cầu `CONVERT()`
- Default expression (`() => 'CURRENT_TIMESTAMP'`) — vendor-specific
- Default boolean (`default: true`) — TypeORM xử lý tốt, ✅ Safe

**Chuẩn:** Ưu tiên set default ở application layer (`@BeforeInsert()` hook hoặc entity constructor) thay vì DB default.

---

### Bước 3: Phân loại mức độ nghiêm trọng

| Mức | Icon | Tiêu chí | Hành động |
|-----|:----:|---------|-----------|
| **CRITICAL** | 🔴 | Gây crash/500 ngay lập tức trên DB đang dùng | Fix ngay, không cần chờ sprint |
| **HIGH** | 🟠 | Gây lỗi khi migrate sang DB khác hoặc trong luồng nghiệp vụ cụ thể | Fix trước khi release |
| **MEDIUM** | 🟡 | Hoạt động nhưng tiềm ẩn rủi ro, thiếu nhất quán | Chuẩn hóa khi có thời gian |
| **LOW** | 🟢 | An toàn, TypeORM đã xử lý hoặc là SQL standard | Không cần xử lý |

### Bước 4: Xuất báo cáo

Ghi kết quả vào `_workspace/Compare/[yyyy-MM-dd]_Compare.md` theo format chuẩn.

**Mỗi issue PHẢI có đầy đủ:**
1. **Mã issue** — `C-xx` (Critical), `H-xx` (High), `M-xx` (Medium), `L-xx` (Low)
2. **Tiêu đề** — Mô tả ngắn gọn
3. **File + dòng** — Đường dẫn chính xác, dùng markdown link
4. **Câu lệnh/code** — Code snippet gây vấn đề
5. **Bảng tương thích** — ✅/❌/⚠️ cho từng DB mục tiêu
6. **Hậu quả** — Mô tả cụ thể lỗi gì xảy ra
7. **Khắc phục** — Code snippet hoặc hướng dẫn fix

**Cuối báo cáo PHẢI có:**
- **Bảng tổng hợp theo mức độ** — Đếm số issue mỗi mức
- **Bảng tổng hợp theo DB** — Mỗi DB có bao nhiêu lỗi Critical/High
- **Danh sách điểm mạnh** — Các kiến trúc đã làm đúng (cross-DB safe)

### Bước 5: Lập kế hoạch xử lý

Chia thành **3 giai đoạn ưu tiên**:
1. **Giai đoạn 1 — CRITICAL:** Fix ngay lập tức
2. **Giai đoạn 2 — HIGH:** Fix trước release
3. **Giai đoạn 3 — MEDIUM:** Chuẩn hóa khi có thời gian

Mỗi giai đoạn phải có diff block (`+`/`-`) cho từng file cần sửa.

---

## Nguyên tắc quan trọng

1. **Không false positive:** Chỉ report những vấn đề thực sự gây lỗi hoặc rủi ro. Nếu TypeORM đã tự xử lý (ví dụ `LIMIT` → `TOP` cho MSSQL), đánh giá là LOW.
2. **Ưu tiên TypeORM API:** Giải pháp ưu tiên luôn là chuyển sang TypeORM Repository/QueryBuilder API thay vì viết raw SQL cross-DB.
3. **Dialect branching là giải pháp cuối:** Chỉ dùng `if (dbType === ...)` khi không thể dùng TypeORM API (ví dụ: DDL commands trong seed scripts).
4. **Kiểm tra Subscriber riêng biệt:** Subscriber là source of bugs phổ biến nhất vì chúng chạy ngầm trên MỌI thao tác write — phải kiểm tra kỹ null-safety.
