# KẾ HOẠCH BÀN GIAO: ĐỔI TÊN & ĐƯA LÊN GITHUB (VERSION 9.0.0)

**Author:** System Architect / DevOps Engineer
**Status:** DRAFT (Chờ Sếp duyệt)

---

## 1. MỤC TIÊU (OBJECTIVES)
Sếp yêu cầu dọn dẹp lại Source Code, đổi tên dự án sang Tiếng Anh cho "sang mồm", chỉ lọc giữ lại các file liên quan đến Frontend và Backend cần thiết để chạy dự án, và đẩy toàn bộ lên một kho lưu trữ (Repository) Private trên GitHub cá nhân.

## 2. PHƯƠNG ÁN KỸ THUẬT (IMPLEMENTATION PLAN)

### 2.1. Đổi tên Dự án (Project Renaming)
- **Đề xuất tên mới:** `Enterprise-Core-ERP` (Hoặc `Corporate-Payment-System`). Sếp có thể tự chọn một tên khác nếu muốn.
- **Vị trí cần đổi:** 
  - Cập nhật trường `"name"` trong file `frontend/package.json`.
  - Cập nhật trường `"name"` trong file `backend/package.json`.
  - Sửa lại tiêu đề trong file cấu hình `docker-compose.yml` (nếu có).
  - *Lưu ý:* Việc đổi tên folder gốc (`thanh-toan-noi-bo`) có thể làm gián đoạn các Terminal đang chạy (Next.js, NestJS), tôi đề xuất chỉ đổi tên bên trong mã nguồn và tên thư mục trên GitHub (Repository Name). Tên folder trên máy sếp có thể đổi sau khi tắt Server.

### 2.2. Dọn dẹp Source Code (Code Cleanup)
- **Chỉ giữ lại Core:** Thiết lập file `.gitignore` ở thư mục gốc để Git **chỉ** nhận diện:
  - Thư mục `frontend/` (Loại bỏ `node_modules`, `.next`)
  - Thư mục `backend/` (Loại bỏ `node_modules`, `dist`)
  - Thư mục `Docs/` (Chứa tài liệu thiết kế quan trọng)
  - `docker-compose.yml`, `setup.sh` (File khởi chạy).
- Các file rác (script Python cũ, file ndm2 nháp) sẽ bị phớt lờ hoàn toàn.

### 2.3. Quy trình Đẩy lên GitHub (GitHub Deployment)
Vì máy tính của sếp chưa cài đặt công cụ dòng lệnh `gh` (GitHub CLI), quá trình đưa lên GitHub sẽ cần sếp hỗ trợ 1 bước nhỏ:
1. **Agent thực hiện:** Chạy lệnh `git init`, thêm `.gitignore`, và tạo gói Commit (Đóng gói mã nguồn) dưới máy local của sếp.
2. **Sếp thực hiện:** Đăng nhập vào trang web `github.com` bằng tài khoản cá nhân, tạo một Repository mới (chọn Private). Sau đó copy cái đường link (Ví dụ: `https://github.com/dangtb/Enterprise-Core-ERP.git`) dán vào đây cho tôi.
3. **Agent thực hiện:** Chạy lệnh `git remote add origin [LINK]` và `git push -u origin main` để đẩy code lên mây.

---

## 3. OPEN QUESTIONS (CẦN SẾP CHỐT)
> [!IMPORTANT]
> Sếp vui lòng chốt giúp tôi 2 vấn đề sau trước khi tôi bắt tay vào gõ lệnh:
> 1. Sếp chốt tên dự án Tiếng Anh chính thức là gì ạ? (`Enterprise-Core-ERP`, `Business-Automation-Platform`, hay tên nào khác?)
> 2. Có cần đẩy cả thư mục `Docs/` lên không, hay đúng nghĩa đen là CHỈ giữ lại `frontend` và `backend` thôi ạ?
