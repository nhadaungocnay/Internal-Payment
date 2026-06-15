import React from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

const MOCK_PERIODS = [
  { code: 1, name: 'Năm 2026', startDate: '2026-01-01', endDate: '2026-12-31' },
  { code: 2, name: 'Quý 1/2026', startDate: '2026-01-01', endDate: '2026-03-31' },
  { code: 3, name: 'Quý 2/2026', startDate: '2026-04-01', endDate: '2026-06-30' },
];

export default function PeriodManagement() {
  return (
    <AdminLayout title="Quản lý Kỳ Ngân sách (Periods)" role="finance">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900">Danh sách Kỳ Ngân Sách</h3>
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
                + Thêm Kỳ Mới
              </button>
            </div>
          </div>
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-600">Mã Kỳ (int)</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Tên Kỳ</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Ngày Bắt Đầu</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Ngày Kết Thúc</th>
                  <th className="px-4 py-3 font-medium text-gray-600 w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {MOCK_PERIODS.map(period => (
                  <tr key={period.code} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-gray-900">{period.code}</td>
                    <td className="px-4 py-3 text-gray-700">{period.name}</td>
                    <td className="px-4 py-3 text-gray-500">{period.startDate}</td>
                    <td className="px-4 py-3 text-gray-500">{period.endDate}</td>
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

PeriodManagement.getLayout = (page: any) => page;
