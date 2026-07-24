import React from 'react';
import { Drawer, Tabs, Timeline, Tag } from 'antd';
import dayjs from 'dayjs';

interface ChangeLogDrawerProps {
  open: boolean;
  onClose: () => void;
  logs?: any[];
}

export default function ChangeLogDrawer({ open, onClose, logs = [] }: ChangeLogDrawerProps) {
  const renderTimeline = () => (
    <Timeline
      items={[
        {
          color: 'green',
          children: (
            <div className="mb-4">
              <div className="flex justify-between items-start">
                <span className="font-bold text-gray-800">Trần Văn Trưởng Phòng IT</span>
                <span className="text-gray-400 text-xs">07:54:33 24/07/2026</span>
              </div>
              <div className="mt-1">
                <Tag color="purple" className="border-none bg-purple-50 text-purple-600 rounded">UPDATE</Tag>
              </div>
              <div className="mt-2 p-3 border border-gray-200 rounded bg-white">
                <div className="text-blue-500 mb-1">
                  <a href="#">[🔗 Xem chi tiết Chi tiết hàng hoá thay đổi]</a>
                </div>
                <div className="text-sm">
                  <span className="font-bold">Tổng tiền:</span> <span className="line-through text-gray-400">0</span> <span className="text-gray-400">→</span> <span className="text-green-500">20,020,020</span>
                </div>
              </div>
            </div>
          ),
        },
        {
          color: 'blue',
          children: (
            <div>
              <div className="flex justify-between items-start">
                <span className="font-bold text-gray-800">Trần Văn Trưởng Phòng IT</span>
                <span className="text-gray-400 text-xs">07:53:06 24/07/2026</span>
              </div>
              <div className="mt-1">
                <Tag color="purple" className="border-none bg-purple-50 text-purple-600 rounded">UPDATE</Tag>
              </div>
              <div className="mt-2 p-3 border border-gray-200 rounded bg-white text-sm space-y-2">
                 <div><span className="font-bold">Hành động:</span> <span className="line-through text-gray-400">Trống</span> <span className="text-gray-400">→</span> <span className="text-green-500">Khởi tạo Tờ trình thanh toán</span></div>
                 <div><span className="font-bold">Tiêu đề / Lý do:</span> <span className="line-through text-gray-400">Trống</span> <span className="text-gray-400">→</span> <span className="text-green-500">qwe</span></div>
                 <div><span className="font-bold">Nguồn ngân sách:</span> <span className="line-through text-gray-400">Trống</span> <span className="text-gray-400">→</span> <span className="text-green-500">Ngân sách IT - Năm 2026</span></div>
              </div>
            </div>
          ),
        },
      ]}
    />
  );

  return (
    <Drawer
      title="Nhật ký thay đổi"
      placement="right"
      onClose={onClose}
      open={open}
      width={500}
      extra={<span className="text-gray-500 cursor-pointer text-sm">↑↓ Sắp xếp</span>}
    >
      <Tabs
        defaultActiveKey="1"
        items={[
          {
            key: '1',
            label: 'Tiến trình',
            children: <div className="p-2">{renderTimeline()}</div>,
          },
          {
            key: '2',
            label: 'Điều chỉnh',
            children: <div className="p-4 text-center text-gray-400">Chưa có điều chỉnh</div>,
          },
        ]}
      />
    </Drawer>
  );
}
