import React from 'react';
import AdminLayout from '../../components/layout/AdminLayout';

export default function FinanceDashboard() {
  return (
    <AdminLayout title="CFO Budget Dashboard" role="finance">
      {/* Advanced Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex gap-4">
        <select className="px-4 py-2 border border-gray-300 rounded-lg text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-green-500">
          <option>Kỳ: Tất cả</option>
          <option>Năm 2026</option>
          <option>Quý 1/2026</option>
        </select>
        <select className="px-4 py-2 border border-gray-300 rounded-lg text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-green-500">
          <option>Luồng duyệt: Tất cả</option>
          <option>Quy trình Marketing</option>
          <option>Quy trình Mua sắm</option>
        </select>
        <select className="px-4 py-2 border border-gray-300 rounded-lg text-sm flex-1 focus:outline-none focus:ring-2 focus:ring-green-500">
          <option>Trạng thái: Hoạt động</option>
          <option>Đã khóa sổ</option>
        </select>
        <button className="px-6 py-2 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-colors">
          Lọc dữ liệu
        </button>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 text-sm font-medium mb-1">Tổng Ngân Sách</h3>
          <p className="text-2xl font-bold text-gray-900">12,500,000,000 đ</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 text-sm font-medium mb-1">Thực Chi (SPENT)</h3>
          <p className="text-2xl font-bold text-red-600">3,200,000,000 đ</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-gray-500 text-sm font-medium mb-1">Đang Cam Kết (HOLD)</h3>
          <p className="text-2xl font-bold text-orange-500">1,000,000,000 đ</p>
        </div>
        <div className="bg-white p-5 rounded-xl shadow-sm border border-green-500 bg-green-50/30">
          <h3 className="text-gray-500 text-sm font-medium mb-1">Khả Dụng Thực Tế</h3>
          <p className="text-2xl font-bold text-green-600">8,300,000,000 đ</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Critical Budgets */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-red-200 col-span-1 lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
            Báo Động Đỏ (Critical Budgets)
          </h2>
          <div className="space-y-4">
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium text-gray-900">Quỹ Mua sắm Thiết bị IT</span>
                <span className="text-red-600 font-bold">Burn Rate: 92%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div className="bg-red-500 h-2.5 rounded-full" style={{ width: '92%' }}></div>
              </div>
              <p className="text-xs text-gray-500 text-right">Chỉ còn: 150,000,000 đ</p>
            </div>
            
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-sm">
                <span className="font-medium text-gray-900">Quỹ Marketing Digital</span>
                <span className="text-orange-500 font-bold">Burn Rate: 86%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div className="bg-orange-500 h-2.5 rounded-full" style={{ width: '86%' }}></div>
              </div>
              <p className="text-xs text-gray-500 text-right">Chỉ còn: 420,000,000 đ</p>
            </div>
          </div>
        </div>

        {/* Charts Placeholder */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center justify-center min-h-[300px]">
          <h2 className="text-sm font-bold text-gray-900 mb-4 self-start w-full">Tỉ Trọng Phân Bổ</h2>
          <div className="relative w-48 h-48 rounded-full border-[16px] border-gray-100 flex items-center justify-center">
            {/* Simple CSS Donut representation */}
            <div className="absolute inset-0 rounded-full border-[16px] border-green-500 border-r-transparent border-b-transparent transform -rotate-45"></div>
            <div className="absolute inset-0 rounded-full border-[16px] border-blue-500 border-l-transparent border-t-transparent border-b-transparent transform rotate-45"></div>
            <div className="absolute inset-0 rounded-full border-[16px] border-orange-500 border-l-transparent border-r-transparent border-t-transparent"></div>
            <div className="text-center">
              <span className="block text-2xl font-bold text-gray-900">12.5B</span>
              <span className="text-xs text-gray-500">Total</span>
            </div>
          </div>
          <div className="flex gap-4 mt-6 text-xs text-gray-600">
            <div className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500 rounded-full"></span> MKT</div>
            <div className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-500 rounded-full"></span> IT</div>
            <div className="flex items-center gap-1"><span className="w-3 h-3 bg-orange-500 rounded-full"></span> HR</div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

FinanceDashboard.getLayout = (page: any) => page;
