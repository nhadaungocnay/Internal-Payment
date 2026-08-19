import RolesClient from './RolesClient';

export default function RolesPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Quản lý Phân quyền</h1>
        <p className="text-gray-500">Cấu hình vai trò và phân quyền hiển thị menu, chức năng</p>
      </div>
      <RolesClient />
    </div>
  );
}
