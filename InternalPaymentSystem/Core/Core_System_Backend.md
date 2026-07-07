# CORE SYSTEM - THIẾT KẾ BACKEND CHI TIẾT (NestJS)

---

## 1. CẤU TRÚC MODULE CORE
```
src/
  ├── core/                     # Hạ tầng bảo mật & tiện ích
  │   ├── guards/
  │   │   ├── jwt-auth.guard.ts     # Xác thực JWT Token
  │   │   └── permissions.guard.ts  # Xác thực C/R/U/D theo ModelAccess
  │   ├── interceptors/
  │   │   └── response.interceptor.ts # Format response chuẩn { data, message, statusCode }
  │   └── filters/
  │       └── all-exceptions.filter.ts
  └── modules/
      ├── auth/                 # Đăng nhập, Token
      ├── system/               # SystemConfig, AppMenu, JobSchedule
      ├── file-storage/         # Attachment (Multer + AWS S3 / Local Disk)
      └── notification/         # WebSockets (Socket.io) + Email
```

---

## 2. API ENDPOINTS

### Auth & User
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/v1/auth/login` | Nhận JWT Token |
| POST | `/api/v1/auth/refresh` | Renew token |
| GET | `/api/v1/users/me` | Lấy profile + permissions của User hiện tại |

### Menu & Config
| Method | Endpoint | Mô tả |
|---|---|---|
| GET | `/api/v1/system/menus` | Lấy Tree Menu (Tự động filter theo Role của User) |
| GET | `/api/v1/system/configs/:key` | Lấy giá trị biến cấu hình |

### Storage & Upload
| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/v1/storage/upload` | Upload Multipart/form-data -> Trả về ID Attachment |
| GET | `/api/v1/storage/download/:id` | Tải/Preview file |

---

## 3. CORE LOGIC CHI TIẾT

### 3.1. Authentication & RBAC (Guard)
```typescript
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector, private modelAccessService: ModelAccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.get('permission', context.getHandler());
    // VD: { model: 'Request', action: 'Create' }
    
    if (!requiredPermission) return true; // API public hoặc chỉ cần Auth Guard

    const request = context.switchToHttp().getRequest();
    const user = request.user; // Đã được giải mã bởi JwtAuthGuard

    // Check Role vs ModelAccess trong DB (Cân nhắc dùng Redis Cache)
    const hasAccess = await this.modelAccessService.checkAccess(user.roles, requiredPermission.model, requiredPermission.action);
    return hasAccess;
  }
}
```
**Cách dùng trên Controller:**
```typescript
@Post()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermission({ model: 'Request', action: 'Create' })
createRequest(@Body() dto: CreateRequestDto) { ... }
```

### 3.2. Menu Builder (Lọc theo quyền)
```typescript
async getMyMenus(user: User): Promise<AppMenu[]> {
  const userRoleIds = user.roles.map(r => r.id);
  const allMenus = await this.menuRepo.find({ order: { Sequence: 'ASC' } });
  
  // Chỉ lấy menu nào chứa Role của User trong mảng RolesAllowed
  const allowedMenus = allMenus.filter(menu => {
    if (!menu.RolesAllowed) return true; // Public menu
    const menuRoles = menu.RolesAllowed.split(',');
    return user.roles.some(ur => menuRoles.includes(ur.code));
  });

  return buildTree(allowedMenus); // Đổi mảng phẳng thành Cây lồng nhau
}
```

### 3.3. File Storage Service (Disk + Clean up)
```typescript
// Cronjob dọn dẹp file rác
@Cron('0 2 * * *') // 2h sáng mỗi ngày
async cleanupOrphanFiles() {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const orphanAttachments = await this.attachmentRepo.find({
    where: { ReferenceID: IsNull(), UploadedAt: LessThan(yesterday) }
  });

  for (const file of orphanAttachments) {
    await this.storageProvider.deleteFile(file.StoragePath); // Xóa file vật lý
    await this.attachmentRepo.remove(file); // Xóa DB
  }
}
```

### 3.4. AuditLog Subscriber (Ghi log tự động)
Sử dụng TypeORM EventSubscriber để hook vào mọi Entity.
```typescript
@EventSubscriber()
export class AuditLogSubscriber implements EntitySubscriberInterface {
  async afterUpdate(event: UpdateEvent<any>) {
    if (this.shouldAudit(event.metadata.tableName)) {
      await event.manager.getRepository(AuditLog).insert({
        Action: 'UPDATE',
        ModelName: event.metadata.tableName,
        RecordID: event.entity.id,
        OldValues: JSON.stringify(event.databaseEntity),
        NewValues: JSON.stringify(event.entity),
        // UserID lấy từ Context (CLS-Hooked hoặc AsyncLocalStorage)
      });
    }
  }
}
```

---

## 4. RỦI RO BACKEND
1. 🔴 **Performance Auth Guard:** Lấy phân quyền từ DB mỗi request sẽ rất chậm. **Khắc phục:** Cache bảng `ModelAccess` của User vào Redis với TTL = 15 phút. Khi thay đổi quyền, Invalid cache.
2. 🔴 **AsyncLocalStorage Memory Leak:** Truyền User Context xuống tầng Subscriber của TypeORM cần dùng `cls-hooked` hoặc `AsyncLocalStorage`, rủi ro tràn RAM nếu request không kết thúc.
3. ⚠️ **File Upload Vulnerability:** Hacker có thể up file `.exe`, `.php` lên server. **Khắc phục:** Multer bắt buộc chặn ext lạ, Validate MIME type (Chỉ cho pdf, png, jpg, excel), và lưu file vào thư mục private (Ngăn truy cập trực tiếp bằng URL).
