import React, { useState } from 'react';
import Link from 'next/link';

// Mock Data
const MOCK_DEPARTMENTS = [{ id: 'd1', name: 'Phòng IT' }, { id: 'd2', name: 'Phòng Marketing' }];
const MOCK_BUDGETS = [{ id: 'b1', name: 'Ngân sách CNTT 2026' }, { id: 'b2', name: 'Ngân sách MKT 2026' }];
const MOCK_STATUSES = [{ id: 's1', name: 'Draft' }, { id: 's2', name: 'Pending Approval' }, { id: 's3', name: 'Approved' }];

const MOCK_REQUESTS = [
  { id: 'REQ-001', requester: 'Nguyễn Văn A', department: 'Phòng IT', budget: 'Ngân sách CNTT 2026', amount: '50,000,000', status: 'Pending Approval', date: '2026-06-15' },
  { id: 'REQ-002', requester: 'Trần Thị B', department: 'Phòng Marketing', budget: 'Ngân sách MKT 2026', amount: '120,000,000', status: 'Approved', date: '2026-06-10' },
];

export default function RequestList() {
  const [filter, setFilter] = useState({ department: '', budget: '', status: '' });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold text-gray-900">Danh sách Đề nghị mua sắm / xin chi</h3>
          <Link href="/request/create" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm">
            + Tạo Đề Nghị
          </Link>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-4 mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Bộ phận</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500">
              <option value="">Tất cả</option>
              {MOCK_DEPARTMENTS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Ngân sách</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500">
              <option value="">Tất cả</option>
              {MOCK_BUDGETS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Trạng thái</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500">
              <option value="">Tất cả</option>
              {MOCK_STATUSES.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 font-medium text-gray-600">Mã Phiếu</th>
                <th className="px-4 py-3 font-medium text-gray-600">Người Đề Nghị</th>
                <th className="px-4 py-3 font-medium text-gray-600">Bộ Phận</th>
                <th className="px-4 py-3 font-medium text-gray-600">Ngân Sách</th>
                <th className="px-4 py-3 font-medium text-gray-600">Số Tiền (VNĐ)</th>
                <th className="px-4 py-3 font-medium text-gray-600">Ngày Tạo</th>
                <th className="px-4 py-3 font-medium text-gray-600">Trạng Thái</th>
                <th className="px-4 py-3 font-medium text-gray-600 w-24">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {MOCK_REQUESTS.map(req => (
                <tr key={req.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-bold text-blue-600">{req.id}</td>
                  <td className="px-4 py-3 text-gray-900">{req.requester}</td>
                  <td className="px-4 py-3 text-gray-500">{req.department}</td>
                  <td className="px-4 py-3 text-gray-500">{req.budget}</td>
                  <td className="px-4 py-3 text-gray-900 font-medium">{req.amount}</td>
                  <td className="px-4 py-3 text-gray-500">{req.date}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${req.status === 'Approved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-blue-600 hover:text-blue-800 cursor-pointer">Chi tiết</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

RequestList.getLayout = (page: any) => page;
