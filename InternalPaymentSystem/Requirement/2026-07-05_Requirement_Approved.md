# Yêu cầu Hệ thống ngày 2026-07-05 (ĐÃ DUYỆT)

## 1. Cơ chế Cài đặt Khởi tạo (Installation Wizard)
- **Bối cảnh:** Hiện tại hệ thống tự động sinh dữ liệu mẫu (seed). Cần nâng cấp cơ chế khởi tạo để mang tính Enterprise.
- **Yêu cầu đối với môi trường Dev/Test:** 
  - Vẫn giữ cơ chế Auto-seed: Hệ thống tự động tạo sẵn tài khoản `admin`/`admin` để phục vụ việc code và test nhanh chóng.
- **Yêu cầu đối với môi trường Production:**
  - Nếu là lần chạy đầu tiên (Database chưa có Admin), hệ thống sẽ khóa toàn bộ route và chuyển hướng về một trang "First-time Setup" (Installation Wizard).
  - Tại giao diện này, người cài đặt hệ thống có thể tạo tài khoản Super Admin với mật khẩu bảo mật do họ tự định nghĩa.
  - Giao diện setup có thể mở rộng để cấu hình nhanh các thông tin cốt lõi (Tên công ty, SMTP Email...) mang lại cảm giác chuyên nghiệp như các hệ thống ERP, CMS lớn (Wordpress, Jira, v.v.).
