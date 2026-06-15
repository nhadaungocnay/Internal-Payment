import React from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

const MOCK_BUDGETS = [
  { code: 101, name: 'Quỹ Mua sắm TSCD' },
  { code: 102, name: 'Quỹ Marketing & PR' },
  { code: 103, name: 'Quỹ Công tác phí' },
  { code: 104, name: 'Quỹ Phúc lợi Nhân viên' }
];

export default function BudgetCategoryManagement() {
  return (
    <AdminLayout title="Danh mục Quỹ (Budgets)" role="finance">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900">Danh sách Danh mục Quỹ</h3>
            <div className="flex items-center gap-3">
              <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                Export Template
              </button>
              <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Import Data
              </button>
              <button className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors shadow-sm">
                + Thêm Quỹ
              </button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-600">Mã Quỹ (int)</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Tên Quỹ</th>
                  <th className="px-4 py-3 font-medium text-gray-600 w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {MOCK_BUDGETS.map(budget => (
                  <tr key={budget.code} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-gray-900">{budget.code}</td>
                    <td className="px-4 py-3 font-medium text-primary">{budget.name}</td>
                    <td className="px-4 py-3 text-green-600 hover:text-green-800 cursor-pointer font-medium">Sửa</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

BudgetCategoryManagement.getLayout = (page: any) => page;
