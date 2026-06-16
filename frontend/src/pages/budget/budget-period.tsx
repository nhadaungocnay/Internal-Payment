import React, { useState } from 'react';

// Mock Data for Periods (Master Data)
const MOCK_PERIODS = [
  { id: 'p1', code: 1, name: 'Năm 2026', startDate: '2026-01-01', endDate: '2026-12-31' },
  { id: 'p2', code: 2, name: 'Quý 1/2026', startDate: '2026-01-01', endDate: '2026-03-31' },
  { id: 'p3', code: 3, name: 'Quý 2/2026', startDate: '2026-04-01', endDate: '2026-06-30' },
];

// Mock Data for Budget Periods
const MOCK_BUDGET_PERIODS = [
  { id: 'bp1', code: 'BP001', name: 'Ngân sách Năm 2026', budgetAmount: '10,000,000,000', remaining: '8,500,000,000', periodName: 'Năm 2026', budgetName: 'Ngân sách Marketing', startDate: '2026-01-01', endDate: '2026-12-31' },
  { id: 'bp2', code: 'BP002', name: 'Ngân sách Quý 1/2026', budgetAmount: '2,500,000,000', remaining: '1,000,000,000', periodName: 'Quý 1/2026', budgetName: 'Ngân sách CNTT', startDate: '2026-01-01', endDate: '2026-03-31' },
];

// Mock Data for Budgets (Master Data)
const MOCK_BUDGETS = [
  { id: 'b1', code: 'MKT', name: 'Ngân sách Marketing' },
  { id: 'b2', code: 'IT', name: 'Ngân sách CNTT' },
  { id: 'b3', code: 'HR', name: 'Ngân sách Nhân sự' },
];

export default function BudgetPeriodManagement() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    budgetId: '',
    periodId: '',
    startDate: '',
    endDate: '',
    budgetAmount: ''
  });

  const handlePeriodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const periodId = e.target.value;
    const selectedPeriod = MOCK_PERIODS.find(p => p.id === periodId);
    
    if (selectedPeriod) {
      // Auto-apply start and end dates from selected Period
      setFormData({
        ...formData,
        periodId,
        startDate: selectedPeriod.startDate,
        endDate: selectedPeriod.endDate
      });
    } else {
      setFormData({
        ...formData,
        periodId: '',
        startDate: '',
        endDate: ''
      });
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900">Quản lý Phân Bổ Ngân Sách (Budget Periods)</h3>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowForm(!showForm)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors shadow-sm"
              >
                {showForm ? 'Đóng Form' : '+ Cấp Ngân Sách Mới'}
              </button>
            </div>
          </div>

          {/* Add New Form */}
          {showForm && (
            <div className="mb-6 p-5 border border-green-100 bg-green-50/30 rounded-xl">
              <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                Tạo Budget Period Mới
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Chọn Ngân Sách (Budget) *</label>
                  <select 
                    value={formData.budgetId}
                    onChange={(e) => setFormData({...formData, budgetId: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white"
                  >
                    <option value="">-- Chọn danh mục Ngân sách --</option>
                    {MOCK_BUDGETS.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Chọn Kỳ (Period) *</label>
                  <select 
                    value={formData.periodId}
                    onChange={handlePeriodChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 bg-white"
                  >
                    <option value="">-- Chọn danh mục kỳ --</option>
                    {MOCK_PERIODS.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.startDate} tới {p.endDate})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Tổng Ngân Sách Cấp (VNĐ) *</label>
                  <input type="number" placeholder="VD: 1000000000" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Ngày Bắt Đầu Thực Tế *</label>
                  <input 
                    type="date" 
                    value={formData.startDate}
                    onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500" 
                  />
                  <p className="text-xs text-gray-500 mt-1">Hệ thống auto điền theo kỳ, nhưng có thể sửa lại.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Ngày Kết Thúc Thực Tế *</label>
                  <input 
                    type="date" 
                    value={formData.endDate}
                    onChange={(e) => setFormData({...formData, endDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500" 
                  />
                </div>
              </div>
              <div className="mt-5 flex justify-end">
                <button className="px-5 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors">
                  Lưu & Cấp Ngân Sách
                </button>
              </div>
            </div>
          )}

          {/* Data Table */}
          <div className="overflow-x-auto rounded-lg border border-gray-200 mt-6">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-600">Mã BP</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Ngân Sách (Budget)</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Kỳ (Period)</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Tên Budget Period</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Tổng Cấp (VNĐ)</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Còn Lại (VNĐ)</th>
                  <th className="px-4 py-3 font-medium text-gray-600 w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {MOCK_BUDGET_PERIODS.map(bp => (
                  <tr key={bp.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-gray-900">{bp.code}</td>
                    <td className="px-4 py-3 text-blue-600 font-medium">{bp.budgetName}</td>
                    <td className="px-4 py-3 text-gray-500">{bp.periodName}</td>
                    <td className="px-4 py-3 text-gray-700">{bp.name}</td>
                    <td className="px-4 py-3 text-gray-900 font-medium">{bp.budgetAmount}</td>
                    <td className="px-4 py-3 text-green-600 font-medium">{bp.remaining}</td>
                    <td className="px-4 py-3 text-green-600 hover:text-green-800 cursor-pointer font-medium">Sửa</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

BudgetPeriodManagement.getLayout = (page: any) => page;
