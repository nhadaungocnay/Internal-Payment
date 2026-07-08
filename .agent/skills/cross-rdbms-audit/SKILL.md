---
name: cross-rdbms-audit
description: >
  Cross-RDBMS Compatibility Audit Skill.
  Automatically triggers when the user requests [CHECK] combined with context related to
  "RDBMS", "database", "cross-database", "PostgreSQL", "MySQL", "MSSQL", "SQLite",
  or "multi DB compatibility".
---

# Cross-RDBMS Compatibility Audit Skill

## Objective

Scan the entire codebase (focusing on `backend/src/`) to detect incompatible code points across DBMS: **PostgreSQL, MySQL/MariaDB, MSSQL, SQLite, Oracle**. Export a report categorized by severity.

## Prerequisites

- **GitNexus Index** must be updated before starting:
  ```bash
  node .gitnexus/run.cjs analyze
  ```
  If it fails → **MUST notify the user**, do not silently ignore.

---

## Execution Process (5 steps)

### Step 1: Run GitNexus Analyze
```bash
node .gitnexus/run.cjs analyze
```
Confirm the index is fresh. Use `query` and `context` to understand the execution flow if necessary.

### Step 2: Scan 9 Check Items

Run grep/search sequentially for **each item** below. Collect all positive hits.

---

#### HM-1: Raw SQL Queries (`.query()`)

**Grep pattern:** `\.query\(` in `backend/src/` (only `*.ts` files, exclude `node_modules`)

**Check each result:**
- **Parameter binding:** `?` only works on MySQL/SQLite. PostgreSQL requires `$1`, MSSQL requires `@0`.
- **Identifier quoting:** `"col"` (PG/MSSQL standard) vs `` `col` `` (MySQL). Double-quotes on MySQL default to string literals.
- **Vendor-specific DDL:** `DISABLE TRIGGER ALL` (PG), `NOCHECK CONSTRAINT` (MSSQL), `PRAGMA` (SQLite), `SET FOREIGN_KEY_CHECKS` (MySQL) — These must be wrapped in an `if (dbType === ...)` block.

**Default Severity:** CRITICAL if in business logic service, MEDIUM if in seed/migration scripts that already have dialect branching.

**Standard:** Replace raw SQL with TypeORM Repository/QueryBuilder API. If raw SQL is mandatory, dialect branching must be used.

---

#### HM-2: Vendor-Specific SQL Operators

**Grep patterns:**
- `ILIKE` — PostgreSQL-only
- `REGEXP` — PG + MySQL only
- `TOP \d+` — MSSQL-only (instead of LIMIT)
- `FETCH NEXT` — MSSQL-only

**Compatibility Table:**

| Operator | PG | MySQL | MSSQL | SQLite |
|----------|:---:|:-----:|:-----:|:------:|
| `ILIKE` | ✅ | ❌ | ❌ | ❌ |
| `REGEXP` | ✅ | ✅ | ❌ | ❌ |
| `LIMIT/OFFSET` | ✅ | ✅ | ❌ | ✅ |
| `TOP n` | ❌ | ❌ | ✅ | ❌ |

**Standard Replacement:**
- `ILIKE` → `LOWER(col) LIKE LOWER(:param)` or TypeORM `ILike()` operator
- `LIMIT/OFFSET` → Use TypeORM `.take()` / `.skip()` (handles dialect internally)

---

#### HM-3: Boolean Handling

**Grep patterns:** Look inside `.andWhere()`, `.where()`, `.orWhere()`:
- `= 1'` or `= 0'` (hardcoded integer for boolean)
- `= true'` or `= false'` (hardcoded literal)

**Compatibility Table:**

| Syntax | PG | MySQL | MSSQL | SQLite |
|-----------|:---:|:-----:|:-----:|:------:|
| `col = 1` | ❌ | ✅ | ✅ | ✅ |
| `col = true` | ✅ | ❌ | ❌ | ❌ |
| `col = :param`, `{param: true}` | ✅ | ✅ | ✅ | ✅ |

**Standard:** **ALWAYS** use parameter binding `{ active: true }` — TypeORM auto-converts to the correct value per dialect.

---

#### HM-4: UUID Handling

**Grep pattern:** `type: 'uuid'` in entities + find everywhere values are assigned to UUID columns.

**Check:**
- Are non-UUID values assigned? (e.g., `'Unknown'`, `''`, `null` for NOT NULL columns)
- PG: `invalid input syntax for type uuid` if assigning non-UUID string
- MSSQL: `Conversion failed when converting from a character string to uniqueidentifier`
- MySQL/SQLite: Passes because uuid is just `varchar(36)`

**Standard:**
- Fallback UUID must be zero-uuid: `'00000000-0000-0000-0000-000000000000'`
- Special check in Subscribers (`afterInsert`, `afterUpdate`, `afterRemove`) — `event.entity?.id` might be undefined

---

#### HM-5: Column Type Mapping

**Grep pattern:** `@Column\(\{.*type:` in `backend/src/entities/`

**Crucial Lookup Table:**

| TypeORM Type | PG | MySQL | MSSQL | SQLite | Rating |
|-------------|:---:|:-----:|:-----:|:------:|:--------:|
| `'uuid'` | `uuid` | `varchar(36)` | `uniqueidentifier` | `varchar(36)` | ✅ Safe |
| `'json'` | `json` | `json` | `nvarchar(MAX)` | `text` | ⚠️ Risky on MSSQL |
| `'jsonb'` | `jsonb` | ❌ | ❌ | ❌ | ❌ PG-only |
| `'simple-json'` | `text` | `text` | `nvarchar(MAX)` | `text` | ✅ Safest |
| `'boolean'` | `boolean` | `tinyint(1)` | `bit` | `integer` | ✅ Safe |
| `'text'` | `text` | `text` | `nvarchar(MAX)` | `text` | ✅ Safe |
| `'decimal'` | `numeric` | `decimal` | `decimal` | `REAL` | ✅ Safe |
| `'numeric'` | `numeric` | `decimal` | `numeric` | `REAL` | ✅ Safe |
| `'date'` | `date` | `date` | `date` | `text` | ✅ Safe |
| `'int'` | `int4` | `int` | `int` | `integer` | ✅ Safe |
| `'varchar'` | `varchar` | `varchar` | `nvarchar` | `text` | ✅ Safe |

**Special Notes:**
- `type: 'json'` → Should be changed to `type: 'simple-json'` for true cross-DB
- Check `decimal` vs `numeric` for mixed usage (makes maintenance hard even if no runtime error)

---

#### HM-6: Subscriber & Event Handling

**Grep pattern:** `@EventSubscriber()`, `afterInsert`, `afterUpdate`, `afterRemove`

**Check:**
- `event.entity` → **can be undefined** when using `UpdateQueryBuilder.execute()` or `QueryBuilder.update().execute()`
- `event.databaseEntity` → **can be undefined** when using `InsertQueryBuilder`
- `event.entityId` → **can be undefined** in bulk operations
- **All values** written to DB inside a subscriber **MUST** pass strict null-checks

**Safety Principle:**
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

**Compatibility Table:**

| Function | PG | MySQL | MSSQL | SQLite |
|----------|:---:|:-----:|:-----:|:------:|
| `NOW()` | ✅ | ✅ | ❌ | ❌ |
| `GETDATE()` | ❌ | ❌ | ✅ | ❌ |
| `CURRENT_TIMESTAMP` | ✅ | ✅ | ✅ | ✅ |
| `CURRENT_DATE` | ✅ | ✅ | ❌ | ✅ |

**Standard:**
- Use TypeORM `@CreateDateColumn()` / `@UpdateDateColumn()` for auto-timestamp
- If raw SQL is needed, use `CURRENT_TIMESTAMP` (SQL standard)

---

#### HM-8: String Functions

**Grep patterns:** `CONCAT(`, `||`, `SUBSTRING(`, `LENGTH(`, `LEN(`, `CHARINDEX(`, `POSITION(`

**Compatibility Table:**

| Function | PG | MySQL | MSSQL | SQLite |
|----------|:---:|:-----:|:-----:|:------:|
| `\|\|` (concat) | ✅ | ❌ | ❌ | ✅ |
| `CONCAT()` | ✅ | ✅ | ✅ | ❌ |
| `LENGTH()` | ✅ | ✅ | ❌ (`LEN()`) | ✅ |
| `SUBSTRING()` | ✅ | ✅ | ✅ | ✅ |
| `POSITION()` | ✅ | ❌ (`LOCATE()`) | ❌ (`CHARINDEX()`) | ❌ |

**Standard:** Avoid string functions in raw SQL. Process data at the application layer (TypeScript) whenever possible.

---

#### HM-9: Default Values in Entity

**Grep pattern:** `default:` in `@Column()` decorators

**Check:**
- Default date as string (`'2099-12-31'`) — PG OK, MSSQL might require `CONVERT()`
- Default expression (`() => 'CURRENT_TIMESTAMP'`) — vendor-specific
- Default boolean (`default: true`) — TypeORM handles well, ✅ Safe

**Standard:** Prefer setting defaults at the application layer (`@BeforeInsert()` hook or entity constructor) instead of DB defaults.

---

### Step 3: Severity Classification

| Severity | Icon | Criteria | Action |
|----------|:----:|----------|--------|
| **CRITICAL** | 🔴 | Causes immediate crash/500 on active DB | Fix immediately, do not wait for sprint |
| **HIGH** | 🟠 | Causes error when migrating to another DB or in specific business flows | Fix before release |
| **MEDIUM** | 🟡 | Works but hides risks, lacks consistency | Standardize when time permits |
| **LOW** | 🟢 | Safe, handled by TypeORM or is SQL standard | No action needed |

### Step 4: Export Report

Write results to `_workspace/Compare/[yyyy-MM-dd]_Compare.md` following standard format.

**Each issue MUST include:**
1. **Issue ID** — `C-xx` (Critical), `H-xx` (High), `M-xx` (Medium), `L-xx` (Low)
2. **Title** — Short description
3. **File + line** — Exact path, use markdown link
4. **Statement/code** — Code snippet causing the problem
5. **Compatibility Table** — ✅/❌/⚠️ for each target DB
6. **Consequence** — Specific description of the error that occurs
7. **Resolution** — Code snippet or fix instruction

**End of report MUST include:**
- **Summary table by severity** — Count issues per severity
- **Summary table by DB** — Count Critical/High errors per DB
- **List of strengths** — Architectural decisions done right (cross-DB safe)

### Step 5: Resolution Planning

Divide into **3 priority phases**:
1. **Phase 1 — CRITICAL:** Fix immediately
2. **Phase 2 — HIGH:** Fix before release
3. **Phase 3 — MEDIUM:** Standardize when time permits

Each phase must have diff blocks (`+`/`-`) for each file needing edits.

---

## Important Principles

1. **No false positives:** Only report issues that genuinely cause errors or risks. If TypeORM handles it automatically (e.g., `LIMIT` → `TOP` for MSSQL), rate it LOW.
2. **Prioritize TypeORM API:** The preferred solution is always migrating to TypeORM Repository/QueryBuilder API over writing cross-DB raw SQL.
3. **Dialect branching is a last resort:** Only use `if (dbType === ...)` when TypeORM API cannot be used (e.g., DDL commands in seed scripts).
4. **Check Subscribers Separately:** Subscribers are the most common source of bugs because they run implicitly on EVERY write operation — ensure strict null-safety.
