'use client';

import React from 'react';
import { Card, Button, message } from 'antd';
import { UserOutlined, ClockCircleOutlined, NotificationOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

interface Employee {
  id?: string;
  EmployeeName?: string;
}

interface WorkflowHistory {
  ToStatus?: { StatusName: string };
  ToStatusName?: string;
}

interface TransactionNode {
  CurrentAssigneeID?: string;
  CurrentApproverID?: string;
  UpdatedAt?: string;
  CreatedAt?: string;
  AssigneeChangedAt?: string;
}

interface TransactionProgressCardProps {
  transactionNode?: TransactionNode;
  history?: WorkflowHistory[];
  status?: string;
  employees?: Employee[];
  isFinal?: boolean;
}

export default function TransactionProgressCard({
  transactionNode,
  history = [],
  status = 'N/A',
  employees = [],
  isFinal = false,
}: TransactionProgressCardProps) {
  const currentStatus = history.length > 0 
    ? (history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName) 
    : (status !== 'N/A' ? status : 'Chưa bắt đầu');

  const activeAssignee = transactionNode?.CurrentApproverID || transactionNode?.CurrentAssigneeID;

  const assigneeName = activeAssignee
    ? employees.find(e => (e.id || (e as any).id) === activeAssignee)?.EmployeeName || activeAssignee
    : 'Không xác định / Đã hoàn thành';

  const calculateWaitTime = () => {
    if (isFinal) {
      return 'Đã kết thúc';
    }
    // Ưu tiên dùng AssigneeChangedAt, nếu chưa có thì dùng tạm UpdatedAt
    const timeRef = transactionNode?.AssigneeChangedAt || transactionNode?.UpdatedAt;
    if (!timeRef) return 'N/A';
    const diffMs = dayjs().diff(dayjs(timeRef));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (diffDays > 0) return `${diffDays} ngày ${diffHours} giờ`;
    if (diffHours > 0) return `${diffHours} giờ ${diffMinutes} phút`;
    if (diffMinutes > 0) return `${diffMinutes} phút`;
    return 'Vừa mới cập nhật';
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return dayjs(dateString).format('HH:mm - DD/MM/YYYY');
  };

  return (
    <Card title="TIẾN TRÌNH HIỆN TẠI" className="shadow-sm sticky top-6 bg-white border-gray-200">
      <div className="flex flex-col space-y-4">
        <div>
          <div className="text-xs text-slate-500 mb-1 uppercase font-semibold">Trạng thái</div>
          <div className="font-bold text-blue-600 text-lg">
            {currentStatus}
          </div>
        </div>
        
        <div>
          <div className="text-xs text-slate-500 mb-1 uppercase font-semibold">Chờ xử lý bởi</div>
          <div className="font-medium flex items-center gap-2">
            <UserOutlined className="text-slate-400" />
            {assigneeName}
          </div>
        </div>
        
        <div>
          <div className="text-xs text-slate-500 mb-1 uppercase font-semibold">Chờ xử lý</div>
          <div className="font-medium flex items-center gap-2 text-orange-500">
            <ClockCircleOutlined />
            {calculateWaitTime()}
          </div>
        </div>

        {activeAssignee && (
          <div className="pt-2">
            <Button type="primary" ghost block icon={<NotificationOutlined />} onClick={() => message.success('Đã gửi thông báo nhắc nhở thành công!')}>
              Nhắc nhở người xử lý
            </Button>
          </div>
        )}

        <hr className="border-slate-100 my-2" />

        <div className="text-sm text-slate-600 space-y-1">
          <div className="flex items-center gap-2">
            <ClockCircleOutlined className="text-slate-400" />
            <span className="font-medium">Ngày tạo:</span> {formatDate(transactionNode?.CreatedAt)}
          </div>
          <div className="flex items-center gap-2">
            <ClockCircleOutlined className="text-slate-400" />
            <span className="font-medium">Cập nhật lần cuối:</span> {formatDate(transactionNode?.UpdatedAt)}
          </div>
        </div>

      </div>
    </Card>
  );
}
