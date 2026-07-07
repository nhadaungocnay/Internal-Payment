# Chi tiết Công việc Thiết lập Môi trường (Task List v1.0.1)
*Chi tiết các công việc cần làm dựa trên lộ trình của Planv1.0.1.md*

---

## [ ] Phase 1: Database Setup
- [ ] Cấu hình TypeORM hỗ trợ đa cơ sở dữ liệu: Dùng **SQLite** cho môi trường Development/Test (chạy cục bộ không cần cài đặt) và **MSSQL** cho Production.
- [ ] Tạo file `docker-compose.yml` chứa cấu hình image `mcr.microsoft.com/mssql/server:2022-latest` để dựng CSDL SQL Server trên Docker (dùng khi cần test môi trường giống thật).

## [ ] Phase 2: Backend (NestJS) Initialization
- [ ] Tạo `backend/package.json` với các thư viện cốt lõi của hệ thống (`@nestjs/core`, `typeorm`, `mssql`, `sqlite3`, `isolated-vm`).
- [ ] Tạo `backend/tsconfig.json` cấu hình TypeScript cho NestJS.
- [ ] Dựng tệp `backend/src/app.module.ts` tự động nạp SQLite hoặc MSSQL tùy biến môi trường (`.env`).
- [ ] Dựng tệp `backend/src/main.ts` khởi chạy Backend ở port 3000.

## [ ] Phase 3: Frontend (Next.js) Initialization
- [ ] Tạo `frontend/package.json` với thư viện Next.js, React, TailwindCSS, React Flow.
- [ ] Tạo cấu hình `frontend/tailwind.config.js` và `frontend/postcss.config.js`.
- [ ] Tạo cấu hình `frontend/tsconfig.json`.

## [ ] Phase 4: Automation Script & Execution
- [ ] Viết file script `setup.sh` ở thư mục gốc để tự động chạy `npm install` cho cả backend và frontend.
- [ ] (Tùy chọn) Khởi chạy `sh setup.sh` để biến mã nguồn thành ứng dụng chạy được.
