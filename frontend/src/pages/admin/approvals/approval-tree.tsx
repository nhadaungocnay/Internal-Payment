import React, { useState } from 'react';
import AdminLayout from '../../../components/layout/AdminLayout';

// Mock Data
const MOCK_TREES = [
  { id: 'TREE01', name: 'Chuỗi duyệt Mua sắm (Dưới 50tr)', group: 'Nhóm phê duyệt Mua Sắm', nodes: 2 },
  { id: 'TREE02', name: 'Chuỗi duyệt Tạm ứng (Cấp TGD)', group: 'Nhóm phê duyệt Tạm ứng', nodes: 3 },
];

export default function ApprovalTreeManagement() {
  const [showForm, setShowForm] = useState(false);
  const [nodes, setNodes] = useState([{ id: 1, position: '', limit: '' }]);

  const addNode = () => {
    setNodes([...nodes, { id: Date.now(), position: '', limit: '' }]);
  };

  const removeNode = (id: number) => {
    setNodes(nodes.filter(n => n.id !== id));
  };

  return (
    <AdminLayout title="Chuỗi Phê Duyệt (Approval Trees)" role="system">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Danh sách Cây/Chuỗi phê duyệt</h3>
            <p className="text-sm text-gray-500 mt-1">Cấu hình luồng duyệt gồm nhiều cấp bậc (Priority) và hạn mức</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
              Export
            </button>
            <button className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2 shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Import
            </button>
            <button 
              onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors shadow-sm"
            >
              {showForm ? 'Đóng Form' : '+ Tạo Chuỗi Mới'}
            </button>
          </div>
        </div>

        {showForm && (
          <div className="p-5 border-b border-gray-200 bg-green-50/30">
            <h4 className="font-semibold text-gray-800 mb-4">Thiết Kế Chuỗi Phê Duyệt</h4>
            
            {/* Header info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Tên Cây/Chuỗi *</label>
                <input type="text" placeholder="VD: Duyệt mua sắm TSCD" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Thuộc Nhóm Phê duyệt *</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all bg-white">
                  <option value="">-- Chọn Nhóm Phê Duyệt --</option>
                  <option value="AG01">Nhóm phê duyệt Mua Sắm</option>
                  <option value="AG02">Nhóm phê duyệt Tạm ứng</option>
                </select>
              </div>
            </div>

            {/* Tree Builder */}
            <div className="bg-white p-4 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h5 className="font-medium text-gray-800">Các Cấp Phê Duyệt (Priority)</h5>
                <button onClick={addNode} className="text-sm text-green-600 font-medium hover:text-green-700 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  Thêm Cấp Duyệt
                </button>
              </div>

              <div className="space-y-3">
                {nodes.map((node, index) => (
                  <div key={node.id} className="flex items-center gap-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <select className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 bg-white">
                        <option value="">-- Chọn Chức danh duyệt --</option>
                        <option value="P02">Trưởng phòng</option>
                        <option value="P04">Kế toán trưởng</option>
                        <option value="P01">Giám đốc</option>
                      </select>
                    </div>
                    <div className="flex-1">
                      <input type="number" placeholder="Hạn mức tối đa (VNĐ) - Bỏ trống nếu không giới hạn" className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20" />
                    </div>
                    <button 
                      onClick={() => removeNode(node.id)}
                      className="text-red-500 hover:text-red-700 p-2"
                      title="Xóa cấp này"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button className="px-5 py-2 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors">
                Lưu Cấu Hình Chuỗi
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-700 uppercase text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">Tên Chuỗi Phê Duyệt</th>
                <th className="px-6 py-4">Thuộc Nhóm</th>
                <th className="px-6 py-4 text-center">Số Cấp Duyệt</th>
                <th className="px-6 py-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {MOCK_TREES.map((tree) => (
                <tr key={tree.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{tree.name}</td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
                      {tree.group}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center font-medium text-gray-900">{tree.nodes} cấp</td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-primary hover:text-blue-700 font-medium mr-3">Cấu hình</button>
                    <button className="text-red-500 hover:text-red-700 font-medium">Xóa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}

ApprovalTreeManagement.getLayout = (page: any) => page;
