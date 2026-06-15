import React from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';
import Link from 'next/link';

export default function WorkflowList() {
  const workflows = [
    { id: 'wf-request', name: 'Quy trình Mua sắm (Request)', status: 'Active', updated: '2026-06-15' },
    { id: 'wf-advance', name: 'Quy trình Tạm ứng (Advance)', status: 'Active', updated: '2026-06-14' },
    { id: 'wf-payment', name: 'Quy trình Thanh toán (Payment)', status: 'Draft', updated: '2026-06-10' },
  ];

  return (
    <AdminLayout title="Workflow Builder" role="system">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-lg font-bold text-gray-900">Danh sách Quy trình Phê duyệt</h2>
          <button className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">
            + Tạo Quy Trình Mới
          </button>
        </div>
        
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-4 font-medium text-gray-600">ID</th>
              <th className="px-6 py-4 font-medium text-gray-600">Tên Quy Trình</th>
              <th className="px-6 py-4 font-medium text-gray-600">Trạng Thái</th>
              <th className="px-6 py-4 font-medium text-gray-600">Cập Nhật Gần Nhất</th>
              <th className="px-6 py-4 font-medium text-gray-600 text-right">Thao Tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {workflows.map((wf) => (
              <tr key={wf.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 font-medium text-gray-900">{wf.id}</td>
                <td className="px-6 py-4 font-bold text-primary">{wf.name}</td>
                <td className="px-6 py-4">
                  <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${wf.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                    {wf.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-gray-500">{wf.updated}</td>
                <td className="px-6 py-4 text-right">
                  <Link href={`/admin/workflows/${wf.id}/builder`} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded text-sm transition-colors">
                    Mở Canvas Kéo Thả
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}

WorkflowList.getLayout = (page: any) => page;
