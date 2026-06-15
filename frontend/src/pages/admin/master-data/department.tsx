import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

// Mock Data
const MOCK_DEPARTMENTS = [
  { id: 'D01', code: 'BGD', name: 'Ban Giám Đốc', parent: '-' },
  { id: 'D02', code: 'KT', name: 'Phòng Kế toán', parent: 'Ban Giám Đốc' },
  { id: 'D03', code: 'IT', name: 'Phòng Công nghệ Thông tin', parent: 'Ban Giám Đốc' },
  { id: 'D04', code: 'HR', name: 'Phòng Nhân sự', parent: 'Ban Giám Đốc' },
];

export default function DepartmentManagement() {
  const [showForm, setShowForm] = useState(false);

  return (
    <AdminLayout title="Quản lý Phòng ban (Departments)" role="system">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header Actions */}
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Danh sách Phòng ban</h3>
            <p className="text-sm text-gray-500 mt-1">Cấu trúc sơ đồ tổ chức công ty</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
              Export Template
            </button>
            <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Import Data
            </button>
            <button 
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors shadow-sm"
            >
              {showForm ? 'Đóng Form' : '+ Thêm Phòng Ban'}
            </button>
          </div>
        </div>

        {/* Add New Form Toggle */}
        {showForm && (
          <div className="p-5 border-b border-gray-200 bg-green-50/30">
            <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Tạo Mới Phòng Ban
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Mã Phòng Ban *</label>
                <input type="text" placeholder="VD: MKT" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Tên Phòng Ban *</label>
                <input type="text" placeholder="VD: Phòng Marketing" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Phòng Ban Cha (Tùy chọn)</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all bg-white">
                  <option value="">-- Chọn phòng ban cha --</option>
                  {MOCK_DEPARTMENTS.map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button className="px-5 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors">
                Lưu Phòng Ban
              </button>
            </div>
          </div>
        )}

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Mã PB</th>
                <th className="px-6 py-4">Tên Phòng Ban</th>
                <th className="px-6 py-4">Phòng Ban Cha</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MOCK_DEPARTMENTS.map((dept, idx) => (
                <tr key={dept.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{dept.code}</td>
                  <td className="px-6 py-4">{dept.name}</td>
                  <td className="px-6 py-4 text-gray-500">{dept.parent}</td>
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

DepartmentManagement.getLayout = (page: any) => page;
