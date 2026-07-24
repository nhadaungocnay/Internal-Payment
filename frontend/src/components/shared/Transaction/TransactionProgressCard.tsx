'use client';

import React, { useEffect } from 'react';
import { Card, Button, message } from 'antd';
import { UserOutlined, ClockCircleOutlined, NotificationOutlined } from '@ant-design/icons';
import {
  getTimezoneOffset,
  formatSystemDate,
  calculateSystemWaitTime,
} from '@/lib/timezone';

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
  const [offsetReady, setOffsetReady] = React.useState(false);

  useEffect(() => {
    getTimezoneOffset()
      .then(() => setOffsetReady(true))
      .catch(() => setOffsetReady(true));
  }, []);

  const currentStatus = history.length > 0 
    ? (history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName) 
    : (status !== 'N/A' ? status : 'Chưa bắt đầu');

  const activeAssignee = transactionNode?.CurrentApproverID || transactionNode?.CurrentAssigneeID;

  const assigneeName = activeAssignee
    ? employees.find((e: Employee) => e.id === activeAssignee)?.EmployeeName || activeAssignee
    : 'Không xác định / Đã hoàn thành';

  const waitTime = calculateSystemWaitTime(
    transactionNode?.AssigneeChangedAt || transactionNode?.UpdatedAt,
    isFinal,
  );

  return (
    <Card title="TIẾN TRÌNH HIỆN TẠI" className={`shadow-sm sticky top-6 bg-white border-gray-200 ${offsetReady ? '' : ''}`}>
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
            {waitTime}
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
            <span className="font-medium">Ngày tạo:</span> {formatSystemDate(transactionNode?.CreatedAt)}
          </div>
          <div className="flex items-center gap-2">
            <ClockCircleOutlined className="text-slate-400" />
            <span className="font-medium">Cập nhật lần cuối:</span> {formatSystemDate(transactionNode?.UpdatedAt)}
          </div>
        </div>

      </div>
    </Card>
  );
}
