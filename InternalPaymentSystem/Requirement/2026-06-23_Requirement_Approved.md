# Các hạng mục Nghiệp vụ đã được duyệt (Approved Requirements) - 2026-06-23

## Mục 4.1. Vấn đề tương thích CSDL khi tìm kiếm chuỗi (Like vs ILike)
**Quyết định phê duyệt:** Phương án A (Viết Utility Function dùng chung)
**Chi tiết triển khai:**
- Tạo một hàm `caseInsensitiveLike(value: string)` nằm ở file utils của backend (ví dụ: `src/utils/db.util.ts`).
- Hàm này sẽ kiểm tra cấu hình `DB_TYPE` trong biến môi trường `.env` hoặc ConfigService. 
- Nếu môi trường cấu hình là `postgres` thì return `ILike(value)`.
- Nếu cấu hình là các hệ quản trị khác (hoặc SQLite) thì return `Like(value)`.
- Áp dụng vào toán tử tìm kiếm trong Object `FindOptionsWhere` của các Service.
