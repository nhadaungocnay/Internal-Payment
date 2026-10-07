# ${meta.name}: Đặc tả Yêu cầu Nghiệp vụ (BRD)

## 1. Tổng quan Nghiệp vụ
- **Mô tả:** ${meta.desc}
- **Phạm vi:** Toàn hệ thống Thanh Toán Nội Bộ.

## 2. Các Tác nhân & Quyền hạn (Actors & Permissions)
| Tác nhân | Vai trò | Quyền hạn chính |
| :--- | :--- | :--- |
${meta.actors.map(a => `| **${a.split("(")[0].trim()}** | ${a.includes("(") ? a.split("(")[1].replace(")", "") : a} | Thực hiện các nghiệp vụ theo phân quyền chuẩn |`).join("\n")}

## 3. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
- **BR-${folderName.toUpperCase()}-01:** Đảm bảo toàn vẹn dữ liệu, kiểm tra ràng buộc nghiệp vụ trước khi ghi nhận trạng thái.
- **BR-${folderName.toUpperCase()}-02:** Tích hợp xác thực RBAC và ghi nhật ký kiểm toán (Audit Log) cho mọi thao tác.

## 4. Các Trường hợp Ngoại lệ (Edge Cases)
- Xử lý lỗi kết nối, mất đồng bộ trạng thái hoặc dữ liệu đầu vào không hợp lệ bằng GlobalExceptionFilter.
