# Bảng tra cứu kiểu dữ liệu TypeORM → RDBMS (Type Matrix)

Tài liệu tham khảo nhanh cho việc chọn `@Column({ type: '...' })` trong entities.

## Kiểu dữ liệu an toàn (Cross-DB Safe) ✅

Các kiểu sau được TypeORM hỗ trợ tốt trên **tất cả** RDBMS:

| TypeORM Type | PostgreSQL | MySQL | MSSQL | SQLite | Ghi chú |
|-------------|-----------|-------|-------|--------|---------|
| `'varchar'` + `length` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `text` | ✅ Luôn kèm `length` |
| `'text'` | `text` | `text` | `nvarchar(MAX)` | `text` | ✅ Cho nội dung dài |
| `'int'` | `int4` | `int` | `int` | `integer` | ✅ |
| `'bigint'` | `int8` | `bigint` | `bigint` | `integer` | ✅ |
| `'decimal'` | `numeric(p,s)` | `decimal(p,s)` | `decimal(p,s)` | `REAL` | ✅ Luôn kèm `precision`, `scale` |
| `'float'` | `float4` | `float` | `float` | `real` | ✅ |
| `'double precision'` | `float8` | `double` | `float` | `real` | ✅ |
| `'boolean'` | `boolean` | `tinyint(1)` | `bit` | `integer` | ✅ TypeORM auto-converts |
| `'date'` | `date` | `date` | `date` | `text` | ✅ Format: `YYYY-MM-DD` |
| `'timestamp'` | `timestamp` | `datetime` | `datetime2` | `text` | ✅ |
| `'uuid'` | `uuid` | `varchar(36)` | `uniqueidentifier` | `varchar(36)` | ✅ TypeORM generates |
| `'simple-json'` | `text` | `text` | `nvarchar(MAX)` | `text` | ✅ Best for JSON cross-DB |
| `'simple-array'` | `text` | `text` | `nvarchar(MAX)` | `text` | ✅ Comma-separated |
| `'simple-enum'` | `enum` (mapped) | `enum` | `nvarchar` | `text` | ✅ TypeORM handles |

## Kiểu dữ liệu cần cẩn trọng ⚠️

| TypeORM Type | PostgreSQL | MySQL | MSSQL | SQLite | Rủi ro |
|-------------|-----------|-------|-------|--------|--------|
| `'json'` | `json` ✅ | `json` ✅ | `nvarchar(MAX)` ⚠️ | `text` ⚠️ | Mất native JSON query trên MSSQL/SQLite |
| `'jsonb'` | `jsonb` ✅ | ❌ | ❌ | ❌ | **PG-only**, crash trên DB khác |
| `'numeric'` | `numeric` ✅ | `decimal` ✅ | `numeric` ✅ | `REAL` ✅ | Lẫn lộn với `decimal` gây khó maintain |
| `'enum'` | PG enum ✅ | MySQL enum ✅ | `nvarchar` ⚠️ | `text` ⚠️ | Mất validation constraint trên MSSQL/SQLite |
| `'money'` | `money` ✅ | ❌ | `money` ✅ | ❌ | **Không cross-DB**, dùng `decimal` thay thế |
| `'bytea'` | `bytea` ✅ | ❌ | ❌ | ❌ | **PG-only**, dùng `'blob'` |

## Kiểu dữ liệu TUYỆT ĐỐI KHÔNG dùng ❌

| TypeORM Type | Lý do |
|-------------|-------|
| `'jsonb'` | Chỉ PostgreSQL, crash trên mọi DB khác |
| `'money'` | Không chuẩn, dùng `decimal(18,2)` |
| `'bytea'` | PG-only, dùng `'blob'` |
| `'citext'` | PG extension, dùng `LOWER()` + `LIKE` |
| `'xml'` | Không nhất quán giữa các DB |
| `'array'` | PG-only, dùng `simple-array` hoặc `simple-json` |

## Primary Key Strategy

| Strategy | PG | MySQL | MSSQL | SQLite | Đánh giá |
|----------|:---:|:-----:|:-----:|:------:|:--------:|
| `@PrimaryGeneratedColumn('uuid')` | ✅ `uuid_generate_v4()` | ✅ App-level | ✅ `NEWID()` | ✅ App-level | ✅ **Recommended** |
| `@PrimaryGeneratedColumn('increment')` | ✅ `SERIAL` | ✅ `AUTO_INCREMENT` | ✅ `IDENTITY` | ✅ `AUTOINCREMENT` | ✅ Safe |
| `@PrimaryGeneratedColumn('rowid')` | ❌ | ❌ | ❌ | ✅ | ❌ SQLite-only |

## Parameter Binding

| Placeholder | PG | MySQL | MSSQL | SQLite |
|-------------|:---:|:-----:|:-----:|:------:|
| `?` | ❌ | ✅ | ❌ | ✅ |
| `$1, $2, ...` | ✅ | ❌ | ❌ | ❌ |
| `@0, @1, ...` | ❌ | ❌ | ✅ | ❌ |
| `:paramName` (TypeORM) | ✅ | ✅ | ✅ | ✅ |

**Kết luận:** LUÔN dùng TypeORM named parameters `:paramName` hoặc Repository/QueryBuilder API.

## Identifier Quoting

| Style | PG | MySQL | MSSQL | SQLite |
|-------|:---:|:-----:|:-----:|:------:|
| `"column"` (double-quote) | ✅ | ❌ (mặc định) | ✅ | ✅ |
| `` `column` `` (backtick) | ❌ | ✅ | ❌ | ❌ |
| `[column]` (bracket) | ❌ | ❌ | ✅ | ❌ |

**Kết luận:** Để TypeORM tự quote identifier. KHÔNG viết raw SQL với identifier quotes.
