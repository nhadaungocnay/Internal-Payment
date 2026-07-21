---
name: requirement-analysis
description: >
  Requirement Deep Analysis Skill (BA + DBA).
  Automatically triggers when user calls [ANALYZE] or when [TALK] discussion
  involves keywords: "phân tích", "so sánh phương án", "tối ưu", "giải pháp",
  "trade-off", "hiệu năng", "kiến trúc", "lựa chọn", "đề xuất giải pháp".
  Produces structured analysis with current state assessment, solution comparison matrix,
  and final recommendation.
---

# Requirement Deep Analysis Skill (BA + DBA)

> **Layer 3 Domain Checklist.** Called by `harness_talk` when the discussion requires deep
> technical analysis, or directly via `[ANALYZE]` keyword.

---

## Trigger Conditions

This skill activates when **any** of the following is true:

1. User explicitly calls `[ANALYZE]` keyword.
2. User calls `[TALK]` and the message contains analysis-related terms:
   - Vietnamese: "phân tích", "so sánh", "tối ưu", "giải pháp", "đề xuất", "lựa chọn", "trade-off"
   - English: "analyze", "compare", "optimize", "solution", "recommendation", "architecture decision"

---

## Output Template (MANDATORY)

When this skill triggers, the output **MUST** contain ALL 5 sections below, written in Vietnamese,
appended to `InternalPaymentSystem/Requirement/[yyyy-MM-dd]_Requirement.md`.

### Section 1: Phân tích Hiện trạng (BA — Current State Analysis)

```markdown
#### 📊 Phân tích hiện trạng (BA)

**Luồng xử lý hiện tại:**

\`\`\`
[Mô tả flow từng bước, đánh số thứ tự]
Step 1 → Step 2 → Step 3 → ...
\`\`\`

**Đánh giá vấn đề:**
- [Bottleneck 1]: Mô tả chi tiết, kèm số liệu nếu có
- [Bottleneck 2]: ...

**Ảnh hưởng đến nghiệp vụ:**
- [Impact 1]: Mô tả tác động đến user/hệ thống
```

**Hướng dẫn:**
- Đọc mã nguồn liên quan bằng `view_file`, `grep_search` để hiểu luồng xử lý thực tế.
- Sử dụng GitNexus `context()` hoặc `query()` để trace execution flow nếu cần.
- Đưa ra số liệu cụ thể (số query, số bước, thời gian ước tính) thay vì mô tả chung chung.

---

### Section 2: Bảng So sánh Phương án (DBA — Solution Comparison Matrix)

```markdown
#### 🏗️ Phân tích phương án giải quyết (DBA)

| Tiêu chí | Phương án A: [Tên] | Phương án B: [Tên] | Phương án C: [Tên] |
|----------|:---:|:---:|:---:|
| **[Tiêu chí 1]** | ... | ... | ... |
| **[Tiêu chí 2]** | ... | ... | ... |
| **Độ phức tạp triển khai** | Thấp/TB/Cao | ... | ... |
| **Phù hợp giai đoạn** | MVP/TB/Enterprise | ... | ... |
```

**Hướng dẫn:**
- Luôn đưa ra **tối thiểu 2 phương án, tối đa 4 phương án** (bao gồm phương án "Giữ nguyên" nếu phù hợp).
- Mỗi phương án phải có mô tả chi tiết bên dưới bảng:
  - Cách hoạt động (1-3 dòng)
  - Trade-off (ưu/nhược điểm rõ ràng)
  - Phù hợp với loại hệ thống nào
- Các tiêu chí so sánh phải liên quan trực tiếp đến vấn đề đang phân tích.
- Sử dụng ✅/❌ hoặc số liệu cụ thể trong ô bảng, KHÔNG dùng mô tả dài.

---

### Section 3: Khuyến nghị (Recommendation)

```markdown
#### 🎯 Khuyến nghị của BA & DBA

Đối với hệ thống **[Tên hệ thống]**, đặc thù:
- [Đặc điểm 1 của dự án]
- [Đặc điểm 2 của dự án]
- [Đặc điểm 3 của dự án]

→ **Phương án [X]** là phù hợp nhất vì [lý do ngắn gọn].

**Lộ trình triển khai đề xuất:**
1. [Bước 1]
2. [Bước 2]
3. [Bước 3]
```

**Hướng dẫn:**
- Khuyến nghị PHẢI dựa trên đặc thù cụ thể của dự án Internal Payment (hệ thống nội bộ, số user hữu hạn, v.v.).
- Nêu rõ lý do tại sao phương án này phù hợp hơn các phương án khác.
- Bao gồm lộ trình triển khai từng bước nếu phương án được chọn.

---

### Section 4: Rủi ro & Biện pháp giảm thiểu (Risk Mitigation)

```markdown
#### ⚠️ Rủi ro & Biện pháp giảm thiểu

| # | Rủi ro | Mức độ | Biện pháp giảm thiểu |
|---|--------|:---:|---------------------|
| R-1 | [Mô tả rủi ro] | 🔴/🟠/🟡 | [Cách xử lý] |
```

**Hướng dẫn:**
- Liệt kê tối thiểu 2 rủi ro của phương án được khuyến nghị.
- Mỗi rủi ro phải có biện pháp giảm thiểu cụ thể, khả thi.

---

### Section 5: Câu hỏi thảo luận (Open Questions)

```markdown
#### ❓ Câu hỏi cần làm rõ

| # | Câu hỏi | Trạng thái |
|---|---------|:---:|
| Q-1 | [Câu hỏi] | ❓ Chờ phản hồi |
```

**Hướng dẫn:**
- Đặt 1-3 câu hỏi mở giúp người dùng đưa ra quyết định cuối cùng.
- Câu hỏi phải liên quan trực tiếp đến trade-off của phương án được khuyến nghị.

---

## Workflow Steps

### Step 1: Xác định phạm vi phân tích
- Parse yêu cầu của user để hiểu vấn đề cần phân tích.
- Xác định các file mã nguồn, entity, service liên quan.

### Step 2: Thu thập dữ liệu hiện trạng
- `view_file` / `grep_search` các file liên quan.
- `context()` / `query()` từ GitNexus nếu cần trace execution flow.
- Đo lường: đếm số query, số bước xử lý, số file ảnh hưởng.

### Step 3: Đề xuất phương án
- Brainstorm tối thiểu 2 phương án giải quyết.
- Đánh giá từng phương án theo các tiêu chí khách quan.

### Step 4: Viết báo cáo
- Sinh output theo đúng 5 section template bắt buộc ở trên.
- Append vào file Requirement ngày hiện tại.

### Step 5: Trình bày & chờ phản hồi
- Tóm tắt kết quả phân tích cho user.
- Đặt câu hỏi mở để user quyết định phương án.

---

## Rules

- ✅ **APPEND ONLY** — không bao giờ ghi đè nội dung cũ trong file Requirement.
- ✅ Luôn đọc mã nguồn thực tế trước khi phân tích, KHÔNG suy đoán.
- ✅ Dùng số liệu cụ thể (số query, số file, thời gian) thay vì mô tả chung chung.
- ✅ Bảng so sánh phải dùng ký hiệu ngắn gọn (✅/❌, số liệu) trong ô.
- ❌ KHÔNG viết code hoặc sửa mã nguồn — chỉ phân tích và ghi tài liệu.
- ❌ KHÔNG bỏ qua bất kỳ section nào trong template 5 phần.
