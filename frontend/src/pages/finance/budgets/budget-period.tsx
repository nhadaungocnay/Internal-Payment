import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

// Mock Data for Dropdowns
const MOCK_PERIODS = [
  { id: 'p1', name: 'Năm 2026', startDate: '2026-01-01', endDate: '2026-12-31' },
  { id: 'p2', name: 'Quý 1/2026', startDate: '2026-01-01', endDate: '2026-03-31' },
  { id: 'p3', name: 'Quý 2/2026', startDate: '2026-04-01', endDate: '2026-06-30' },
];

const MOCK_BUDGETS = [
  { id: 'b1', name: 'Quỹ Mua sắm TSCD' },
  { id: 'b2', name: 'Quỹ Marketing & PR' },
  { id: 'b3', name: 'Quỹ Công tác phí' },
  { id: 'b4', name: 'Quỹ Phúc lợi Nhân viên' }
];

// Mock Data for BudgetPeriod List
const INITIAL_BUDGET_PERIODS = [
  { id: 1, budgetName: 'Quỹ Mua sắm TSCD', periodName: 'Năm 2026', amount: 5000000000, remaining: 4500000000, beginDate: '2026-01-01', endDate: '2026-12-31' },
  { id: 2, budgetName: 'Quỹ Marketing & PR', periodName: 'Năm 2026', amount: 3000000000, remaining: 1200000000, beginDate: '2026-01-01', endDate: '2026-12-31' },
  { id: 3, budgetName: 'Quỹ Mua sắm TSCD', periodName: 'Quý 1/2026', amount: 1500000000, remaining: 1500000000, beginDate: '2026-01-01', endDate: '2026-03-31' },
  { id: 4, budgetName: 'Quỹ Công tác phí', periodName: 'Quý 1/2026', amount: 500000000, remaining: 100000000, beginDate: '2026-01-01', endDate: '2026-03-31' },
];

export default function BudgetPeriodList() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    budgetId: '',
    periodId: '',
    amount: '',
    beginDate: '',
    endDate: ''
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount);
  };

  const handlePeriodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const pId = e.target.value;
    const selectedPeriod = MOCK_PERIODS.find(p => p.id === pId);
    
    setFormData(prev => ({
      ...prev,
      periodId: pId,
      // Auto-fill dates based on selected period
      beginDate: selectedPeriod ? selectedPeriod.startDate : '',
      endDate: selectedPeriod ? selectedPeriod.endDate : ''
    }));
  };

  return (
    <AdminLayout title="Quản lý Phân bổ Ngân sách (Budget Period)" role="finance">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[500px]">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-xl">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Danh sách Cấp Phát (Budget Periods)</h3>
            <p className="text-sm text-gray-500 mt-1">Quản lý số tiền ngân sách được cấp theo từng kỳ</p>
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
              {showForm ? 'Đóng Form' : '+ Thêm Cấp Phát Mới'}
            </button>
          </div>
        </div>

        {/* Add New Form */}
        {showForm && (
          <div className="p-6 border-b border-gray-200 bg-green-50/30">
            <h4 className="font-bold text-gray-800 mb-4">Tạo Budget Period Mới</h4>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="col-span-1">
                <label className="block text-xs font-medium text-gray-700 mb-1">Danh Mục Quỹ</label>
                <select 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none bg-white"
                  value={formData.budgetId}
                  onChange={e => setFormData({...formData, budgetId: e.target.value})}
                >
                  <option value="">-- Chọn Quỹ --</option>
                  {MOCK_BUDGETS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </div>
              <div className="col-span-1">
                <label className="block text-xs font-medium text-gray-700 mb-1">Kỳ Ngân Sách</label>
                <select 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none bg-white"
                  value={formData.periodId}
                  onChange={handlePeriodChange}
                >
                  <option value="">-- Chọn Kỳ --</option>
                  {MOCK_PERIODS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="col-span-1">
                <label className="block text-xs font-medium text-gray-700 mb-1">Ngày Bắt Đầu (Auto)</label>
                <input 
                  type="date" 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none bg-gray-50"
                  value={formData.beginDate}
                  onChange={e => setFormData({...formData, beginDate: e.target.value})}
                />
              </div>
              <div className="col-span-1">
                <label className="block text-xs font-medium text-gray-700 mb-1">Ngày Kết Thúc (Auto)</label>
                <input 
                  type="date" 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none bg-gray-50"
                  value={formData.endDate}
                  onChange={e => setFormData({...formData, endDate: e.target.value})}
                />
              </div>
              <div className="col-span-1">
                <label className="block text-xs font-medium text-gray-700 mb-1">Số Tiền (VND)</label>
                <input 
                  type="number" 
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none bg-white font-bold"
                  placeholder="0"
                  value={formData.amount}
                  onChange={e => setFormData({...formData, amount: e.target.value})}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button className="px-5 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors shadow-sm">
                Lưu Dữ Liệu
              </button>
            </div>
          </div>
        )}

        {/* Data List */}
        <div className="p-6">
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-600">Tên Ngân Sách</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Kỳ Ngân Sách</th>
                  <th className="px-4 py-3 font-medium text-gray-600 text-right">Số Tiền Ngân Sách</th>
                  <th className="px-4 py-3 font-medium text-gray-600 text-right">Số Tiền Còn Lại</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Ngày Bắt Đầu</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Ngày Kết Thúc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {INITIAL_BUDGET_PERIODS.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-bold text-primary">{item.budgetName}</td>
                    <td className="px-4 py-3 text-gray-700 font-medium">{item.periodName}</td>
                    <td className="px-4 py-3 text-gray-900 font-bold text-right">{formatCurrency(item.amount)} ₫</td>
                    <td className="px-4 py-3 font-bold text-right text-green-600">{formatCurrency(item.remaining)} ₫</td>
                    <td className="px-4 py-3 text-gray-500">{item.beginDate}</td>
                    <td className="px-4 py-3 text-gray-500">{item.endDate}</td>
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

BudgetPeriodList.getLayout = (page: any) => page;
