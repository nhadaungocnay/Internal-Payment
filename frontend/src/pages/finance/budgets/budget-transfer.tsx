import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

const MOCK_TRANSFERS = [
  { id: 'TRX-001', date: '2026-05-10', from: 'Quỹ Marketing & PR', to: 'Quỹ Mua sắm TSCD', amount: 50000000, reason: 'Chuyển tiền mua laptop cho team MKT', status: 'Hoàn tất' },
  { id: 'TRX-002', date: '2026-06-01', from: 'Quỹ Phúc lợi Nhân viên', to: 'Quỹ Công tác phí', amount: 20000000, reason: 'Bổ sung công tác phí tháng 6', status: 'Hoàn tất' },
];

export default function BudgetTransfer() {
  const [showForm, setShowForm] = useState(false);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN').format(amount);
  };

  return (
    <AdminLayout title="Điều Chuyển Ngân Sách (Transfer)" role="finance">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 min-h-[500px]">
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 rounded-t-xl">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Lịch Sử Điều Chuyển Ngân Sách</h3>
            <p className="text-sm text-gray-500 mt-1">Ghi nhận các giao dịch chuyển tiền giữa các quỹ</p>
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
              {showForm ? 'Trở về Danh sách' : '+ Tạo Lệnh Điều Chuyển'}
            </button>
          </div>
        </div>

        {/* Form Create */}
        {showForm ? (
          <div className="p-8 max-w-2xl mx-auto">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Tạo Lệnh Điều Chuyển Mới</h2>
            <form className="space-y-5">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Từ Quỹ (Nguồn)</label>
                  <select className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none">
                    <option>Quỹ Marketing & PR</option>
                    <option>Quỹ Mua sắm TSCD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Đến Quỹ (Đích)</label>
                  <select className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none">
                    <option>Quỹ Phúc lợi Nhân viên</option>
                    <option>Quỹ Công tác phí</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số tiền điều chuyển (VND)</label>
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Lý do điều chuyển</label>
                <textarea 
                  rows={3} 
                  className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-green-500 outline-none"
                  placeholder="Nhập lý do chuyển tiền..."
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
                  Xác nhận Chuyển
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
                    <th className="px-4 py-3 font-medium text-gray-600">Từ Quỹ (Nguồn)</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Đến Quỹ (Đích)</th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-right">Số Tiền (VND)</th>
                    <th className="px-4 py-3 font-medium text-gray-600">Lý do</th>
                    <th className="px-4 py-3 font-medium text-gray-600 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {MOCK_TRANSFERS.map(trx => (
                    <tr key={trx.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-bold text-gray-900">{trx.id}</td>
                      <td className="px-4 py-3 text-gray-500">{trx.date}</td>
                      <td className="px-4 py-3 font-medium text-primary">{trx.from}</td>
                      <td className="px-4 py-3 font-medium text-primary">{trx.to}</td>
                      <td className="px-4 py-3 text-gray-900 font-bold text-right">{formatCurrency(trx.amount)} ₫</td>
                      <td className="px-4 py-3 text-gray-600">{trx.reason}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                          {trx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {MOCK_TRANSFERS.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                        Chưa có giao dịch điều chuyển nào.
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

BudgetTransfer.getLayout = (page: any) => page;
