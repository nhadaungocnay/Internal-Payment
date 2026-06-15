import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

// Mock Data
const MOCK_GROUPS = [
  { id: 'AG01', type: 'Động (ApprovalTree)', name: 'Nhóm phê duyệt Mua Sắm', description: 'Dùng cho các Tờ trình Mua sắm TSCD' },
  { id: 'AG02', type: 'Động (ApprovalTree)', name: 'Nhóm phê duyệt Tạm ứng', description: 'Dùng cho các khoản Tạm ứng công tác' },
  { id: 'AG03', type: 'Cố định 1 luồng', name: 'Nhóm duyệt Kế toán trưởng', description: 'Chỉ có 1 người duyệt duy nhất' },
];

export default function ApprovalGroupManagement() {
  const [showForm, setShowForm] = useState(false);

  return (
    <AdminLayout title="Nhóm Phê Duyệt (Approval Groups)" role="system">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Danh sách Nhóm Phê duyệt</h3>
            <p className="text-sm text-gray-500 mt-1">Quản lý các nhóm duyệt để gắn vào Workflow Status</p>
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
              {showForm ? 'Đóng Form' : '+ Tạo Nhóm Mới'}
            </button>
          </div>
        </div>

        {showForm && (
          <div className="p-5 border-b border-gray-200 bg-green-50/30">
            <h4 className="font-semibold text-gray-800 mb-4">Tạo Nhóm Phê Duyệt Mới</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Tên Nhóm Phê Duyệt *</label>
                <input type="text" placeholder="VD: Nhóm Phê duyệt Mua sắm" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Loại (ApprovalGroupType)</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all bg-white">
                  <option value="1">Động (Gắn với Cây phê duyệt nhiều cấp)</option>
                  <option value="0">Cố định 1 luồng (Chỉ định rõ người)</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button className="px-5 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors">
                Lưu Nhóm
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Tên Nhóm</th>
                <th className="px-6 py-4">Loại Nhóm</th>
                <th className="px-6 py-4">Mô tả</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MOCK_GROUPS.map((group) => (
                <tr key={group.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{group.name}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                      {group.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-500">{group.description}</td>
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

ApprovalGroupManagement.getLayout = (page: any) => page;
