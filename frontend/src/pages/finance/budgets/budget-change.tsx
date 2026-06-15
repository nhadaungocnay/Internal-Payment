import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

const MOCK_CHANGES = [
  { id: 'CHG-001', date: '2026-02-15', type: 'Tăng Ngân Sách', budget: 'Quỹ Mua sắm TSCD', amount: 200000000, reason: 'Bổ sung ngân sách mua server mới (QĐ 12/2026)', status: 'Hoàn tất' },
  { id: 'CHG-002', date: '2026-04-20', type: 'Giảm Ngân Sách', budget: 'Quỹ Marketing & PR', amount: 150000000, reason: 'Thu hồi do hủy chiến dịch mùa hè', status: 'Hoàn tất' },
];

export default function BudgetChange() {
  const [showForm, setShowForm] = useState(false);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount);
  };

  return (
    <AdminLayout title="Điều Chỉnh Ngân Sách (Change)" role="finance">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[500px]">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-xl">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Lịch Sử Điều Chỉnh Ngân Sách</h3>
            <p className="text-sm text-gray-500 mt-1">Ghi nhận các giao dịch Cấp thêm hoặc Thu hồi ngân sách</p>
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
              {showForm ? 'Trở về Danh sách' : '+ Tạo Lệnh Điều Chỉnh'}
            </button>
          </div>
        </div>

        {/* Form Create */}
        {showForm ? (
          <div className="p-8 max-w-2xl mx-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Tạo Lệnh Tăng / Giảm Ngân Sách Mới</h2>
            <form className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loại Điều Chỉnh</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer p-3 border border-green-500 bg-green-50 rounded-lg flex-1">
                    <input type="radio" name="changeType" defaultChecked className="text-green-600" />
                    <span className="font-medium text-green-700">Tăng Ngân Sách (Cấp thêm)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer p-3 border border-gray-200 hover:bg-gray-50 rounded-lg flex-1">
                    <input type="radio" name="changeType" className="text-red-600" />
                    <span className="font-medium text-gray-700">Giảm Ngân Sách (Thu hồi)</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quỹ cần điều chỉnh</label>
                <select className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none">
                  <option>Quỹ Marketing & PR</option>
                  <option>Quỹ Mua sắm TSCD</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số tiền (VND)</label>
                <div className="relative">
                  <input 
                    type="text" 
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 pl-12 focus:ring-2 focus:ring-green-500 outline-none text-xl font-bold text-gray-900"
                    placeholder="0"
                  />
                  <span className="absolute left-4 top-2.5 text-gray-500 font-bold">₫</span>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lý do điều chỉnh (Căn cứ theo quyết định số...)</label>
                <textarea 
                  rows={3} 
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none"
                  placeholder="Nhập lý do..."
                ></textarea>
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
                  Xác nhận Điều chỉnh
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
                    <th className="px-4 py-3 font-medium text-gray-600">Mã Lệnh</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Ngày tạo</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Loại Điều Chỉnh</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Quỹ Bị Ảnh Hưởng</th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-right">Số Tiền (VND)</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Lý do</th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {MOCK_CHANGES.map(chg => (
                    <tr key={chg.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-gray-900">{chg.id}</td>
                      <td className="px-4 py-3 text-gray-500">{chg.date}</td>
                      <td className="px-4 py-3 font-bold">
                        <span className={chg.type.includes('Tăng') ? 'text-green-600' : 'text-red-600'}>
                          {chg.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-primary">{chg.budget}</td>
                      <td className="px-4 py-3 text-gray-900 font-bold text-right">{formatCurrency(chg.amount)} ₫</td>
                      <td className="px-4 py-3 text-gray-600">{chg.reason}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          {chg.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

BudgetChange.getLayout = (page: any) => page;
