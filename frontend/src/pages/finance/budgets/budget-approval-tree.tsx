import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

const MOCK_APPROVAL_TREES = [
  { id: 'tree-1', name: 'Quy trình Marketing' },
  { id: 'tree-2', name: 'Quy trình Mua sắm' },
  { id: 'tree-3', name: 'Quy trình Tuyển dụng' },
];

const MOCK_BUDGETS = [
  { id: 'b1', name: 'Quỹ Mua sắm TSCD' },
  { id: 'b2', name: 'Quỹ Marketing & PR' },
  { id: 'b3', name: 'Quỹ Công tác phí' },
  { id: 'b4', name: 'Quỹ Phúc lợi Nhân viên' }
];

const MOCK_MAPPINGS = [
  { id: 1, budgetName: 'Quỹ Marketing & PR', treeName: 'Quy trình Marketing', beginDate: '2026-01-01', endDate: '2026-12-31' },
  { id: 2, budgetName: 'Quỹ Mua sắm TSCD', treeName: 'Quy trình Mua sắm', beginDate: '2026-01-01', endDate: '2026-12-31' },
];

export default function BudgetApprovalTree() {
  const [showForm, setShowForm] = useState(false);

  return (
    <AdminLayout title="Map Quỹ vào Luồng Duyệt (Approval Tree)" role="finance">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[500px]">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-xl">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Danh sách Cấu hình Map Quỹ - Luồng Duyệt</h3>
            <p className="text-sm text-gray-500 mt-1">Định nghĩa Tờ trình thuộc Luồng nào thì được xài Quỹ nào</p>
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
              {showForm ? 'Trở về Danh sách' : '+ Tạo Mapping Mới'}
            </button>
          </div>
        </div>

        {/* Form Create */}
        {showForm ? (
          <div className="p-8 max-w-2xl mx-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Tạo Mapping Ngân Sách - Luồng Phê Duyệt</h2>
            <form className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Chọn Ngân Sách (Quỹ)</label>
                <select className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="">-- Vui lòng chọn Quỹ --</option>
                  {MOCK_BUDGETS.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Áp dụng cho Luồng Phê Duyệt</label>
                <select className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="">-- Vui lòng chọn Cây Phê Duyệt --</option>
                  {MOCK_APPROVAL_TREES.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngày Bắt Đầu Áp Dụng</label>
                  <input 
                    type="date" 
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ngày Kết Thúc</label>
                  <input 
                    type="date" 
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none text-gray-900"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Hủy bỏ
                </button>
                <button type="button" className="px-5 py-2 bg-green-600 text-white font-medium hover:bg-green-700 rounded-lg transition-colors shadow-sm">
                  Lưu Cấu Hình
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Data List */
          <div className="p-6">
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 font-medium text-gray-600 w-16">STT</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Tên Ngân Sách (Quỹ)</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Áp Dụng Cho Luồng Duyệt</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Ngày Bắt Đầu</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Ngày Kết Thúc</th>
                    <th className="px-4 py-3 font-medium text-gray-600 w-24">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {MOCK_MAPPINGS.map((map, index) => (
                    <tr key={map.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                      <td className="px-4 py-3 font-bold text-primary">{map.budgetName}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{map.treeName}</td>
                      <td className="px-4 py-3 text-gray-500">{map.beginDate}</td>
                      <td className="px-4 py-3 text-gray-500">{map.endDate}</td>
                      <td className="px-4 py-3 text-red-600 hover:text-red-800 cursor-pointer font-medium">Xóa</td>
                    </tr>
                  ))}
                  {MOCK_MAPPINGS.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        Chưa có cấu hình map Quỹ nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

BudgetApprovalTree.getLayout = (page: any) => page;
