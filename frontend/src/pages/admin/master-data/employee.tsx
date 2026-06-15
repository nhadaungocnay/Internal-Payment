import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

// Mock Data
const MOCK_EMPLOYEES = [
  { id: 'E001', code: 'EMP001', name: 'Nguyễn Văn A', email: 'nva@company.com', department: 'Phòng Công nghệ Thông tin', position: 'Nhân viên' },
  { id: 'E002', code: 'EMP002', name: 'Trần Thị B', email: 'ttb@company.com', department: 'Phòng Kế toán', position: 'Kế toán trưởng' },
  { id: 'E003', code: 'EMP003', name: 'Lê Văn C', email: 'lvc@company.com', department: 'Ban Giám Đốc', position: 'Giám đốc' },
];

export default function EmployeeManagement() {
  const [showForm, setShowForm] = useState(false);

  return (
    <AdminLayout title="Quản lý Nhân sự (Employees)" role="system">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Danh sách Nhân viên</h3>
            <p className="text-sm text-gray-500 mt-1">Quản lý nhân sự và phân quyền phê duyệt cơ bản</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
              Export
            </button>
            <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Import
            </button>
            <button 
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors shadow-sm"
            >
              {showForm ? 'Đóng Form' : '+ Thêm Nhân Sự'}
            </button>
          </div>
        </div>

        {showForm && (
          <div className="p-5 border-b border-gray-200 bg-green-50/30">
            <h4 className="font-semibold text-gray-800 mb-4">Tạo Mới Nhân Sự</h4>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mã NV *</label>
                <input type="text" placeholder="EMP..." className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Họ và Tên *</label>
                <input type="text" placeholder="Nguyễn Văn A" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Phòng ban</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all bg-white">
                  <option value="">-- Chọn --</option>
                  <option value="D01">Ban Giám Đốc</option>
                  <option value="D02">Phòng Kế toán</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Chức vụ</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all bg-white">
                  <option value="">-- Chọn --</option>
                  <option value="P01">Giám đốc</option>
                  <option value="P02">Nhân viên</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button className="px-5 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors">
                Lưu Nhân Sự
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Mã NV</th>
                <th className="px-6 py-4">Họ và Tên</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Phòng ban</th>
                <th className="px-6 py-4">Chức vụ</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MOCK_EMPLOYEES.map((emp) => (
                <tr key={emp.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{emp.code}</td>
                  <td className="px-6 py-4">{emp.name}</td>
                  <td className="px-6 py-4">{emp.email}</td>
                  <td className="px-6 py-4">{emp.department}</td>
                  <td className="px-6 py-4">{emp.position}</td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-primary hover:text-blue-700 font-medium mr-3">Sửa</button>
                    <button className="text-red-500 hover:text-red-700 font-medium">Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

EmployeeManagement.getLayout = (page: any) => page;
