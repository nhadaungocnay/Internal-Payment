'use client';

import React from 'react';
import { Card } from 'antd';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

export default function ApprovalInboxPage() {
  const { formatCurrency } = useSystemFormatter();

  const pendingItems = [
    { id: 1, type: 'Yêu cầu thanh toán', seq: 'EXP-2023-001', amount: 10000000, requester: 'Nguyễn Văn A' },
    { id: 2, type: 'Điều chuyển ngân sách', seq: 'BGT-2023-012', amount: 50000000, requester: 'Trần Thị B' },
  ];

  const approvedItems = [
    { id: 3, type: 'Yêu cầu thanh toán', seq: 'EXP-2023-002', amount: 5000000, requester: 'Lê Văn C' },
  ];

  const renderCard = (item: any) => (
    <Card key={item.id} className="mb-3 cursor-pointer hover:shadow-md transition-shadow" styles={{ body: { padding: '16px' } }}>
      <div className="space-y-2">
        <div className="flex justify-between items-start">
          <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">{item.type}</span>
          <span className="text-sm font-medium text-gray-500">{item.seq}</span>
        </div>
        <div className="font-bold">{formatCurrency(item.amount)}</div>
        <div className="text-sm text-gray-600">Người yêu cầu: {item.requester}</div>
      </div>
    </Card>
  );

  return (
    <div className="h-full flex flex-col space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Hộp thư phê duyệt</h1>

      <div className="grid grid-cols-3 gap-6 flex-1 overflow-hidden">
        {/* Cột 1: Chờ duyệt */}
        <div className="flex flex-col bg-slate-50 p-4 rounded-lg border">
          <h2 className="font-semibold text-lg mb-4 flex justify-between items-center">
            Chờ duyệt
            <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full">{pendingItems.length}</span>
          </h2>
          <div className="flex-1 overflow-y-auto pr-2">
            {pendingItems.map(renderCard)}
          </div>
        </div>

        {/* Cột 2: Đã duyệt */}
        <div className="flex flex-col bg-slate-50 p-4 rounded-lg border">
          <h2 className="font-semibold text-lg mb-4 flex justify-between items-center">
            Đã duyệt
            <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full">{approvedItems.length}</span>
          </h2>
          <div className="flex-1 overflow-y-auto pr-2">
            {approvedItems.map(renderCard)}
          </div>
        </div>

        {/* Cột 3: Đã từ chối */}
        <div className="flex flex-col bg-slate-50 p-4 rounded-lg border">
          <h2 className="font-semibold text-lg mb-4 flex justify-between items-center">
            Đã từ chối
            <span className="bg-red-100 text-red-700 text-xs px-2 py-1 rounded-full">0</span>
          </h2>
          <div className="flex-1 overflow-y-auto pr-2">
            {/* Trống */}
          </div>
        </div>
      </div>
    </div>
  );
}
