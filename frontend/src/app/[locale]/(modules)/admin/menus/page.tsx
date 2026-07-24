import MenusClient from './MenusClient';

export default function MenusPage() {
  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Quản lý Menu Hệ thống</h1>
        <p className="text-gray-500">Chỉnh sửa tên nhãn, biểu tượng, thứ tự hiển thị và trạng thái bật/tắt của các menu.</p>
      </div>
      <MenusClient />
    </div>
  );
}
