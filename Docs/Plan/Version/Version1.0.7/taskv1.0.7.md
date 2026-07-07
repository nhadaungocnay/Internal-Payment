# Checklist Công việc Version 1.0.7 (Mở rộng Portal Data Model)

- [x] Backend Entities
  - [x] Khởi tạo `RequestItem.entity.ts`
  - [x] Khởi tạo `PaymentItem.entity.ts`
  - [x] Bổ sung `title`, `departmentId` và quan hệ OneToMany vào `Request.entity.ts`
  - [x] Bổ sung `title`, `departmentId`, `expectedDate` vào `Advance.entity.ts`
  - [x] Bổ sung `title`, `departmentId` và quan hệ OneToMany vào `Payment.entity.ts`
- [x] Backend Logic
  - [x] Đăng ký 2 entity mới vào `app.module.ts`
  - [x] Sửa đổi hàm `createRequest` trong `portal.service.ts` để lưu `RequestItem`
  - [x] Sửa đổi hàm `createAdvance` trong `portal.service.ts` 
  - [x] Sửa đổi hàm `createPayment` trong `portal.service.ts` để lưu `PaymentItem`
- [x] Frontend (Next.js)
  - [x] Mở rộng UI form (Dynamic Form Field) cho `PortalDashboard.tsx`
- [x] Verification
  - [x] Khởi động lại server để TypeORM sync DB
  - [x] Tạo Walkthrough artifact và lưu vào thư mục `Version1.0.7`
