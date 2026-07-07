# Chi tiết Công việc Module 1 (Task List v1.0.2)

## [ ] Phase 1: Database Entities
- [ ] Tạo file `backend/src/entities/Registry.entity.ts`.
- [ ] Khai báo entity `SysConditionDictionary` và `SysValidatorDictionary`.
- [ ] Import vào mảng entities trong `app.module.ts`.

## [ ] Phase 2: Backend APIs
- [ ] Viết `RegistryService` để thực hiện CRUD (findAll, findOne, create, update, delete).
- [ ] Viết `RegistryController` phơi bày các API RESTful ở endpoint `/registry/...`.
- [ ] Viết `SandboxController` với endpoint `POST /sandbox/evaluate`.

## [ ] Phase 3: Frontend Integration
- [ ] Cập nhật file `frontend/src/components/RegistryManager.tsx`.
- [ ] Thêm thư viện `axios` để gọi API.
- [ ] Code logic fetch danh sách từ Backend.
- [ ] Code tính năng lưu Script xuống DB.
- [ ] Code tính năng Test Script gọi qua Sandbox API.
