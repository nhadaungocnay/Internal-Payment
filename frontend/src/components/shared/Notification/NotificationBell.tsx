'use client';

import React, { useState } from 'react';
import useSWR from 'swr';
import { Badge, Popover, Button, List, Typography, Empty, Tooltip } from 'antd';
import { message } from '@/lib/feedback';
import { BellOutlined, CheckOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { fetcher } from '@/lib/swr-fetcher';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/vi';

dayjs.extend(relativeTime);
dayjs.locale('vi');

const { Text } = Typography;

interface NotificationItem {
  id: string;
  Title: string;
  Message: string;
  IsRead: boolean;
  ActionUrl?: string;
  CreatedAt: string;
}

export default function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const { data, mutate } = useSWR('/v1/notifications/my-notifications', fetcher, {
    refreshInterval: 10000, // Auto poll every 10s
  });

  const notifications: NotificationItem[] = data?.items || [];
  const unreadCount: number = data?.unreadCount || 0;

  const handleMarkAsRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await api.patch(`/v1/notifications/${id}/read`);
      mutate();
    } catch {
      // silent
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.patch('/v1/notifications/mark-all-read');
      message.success('Đã đánh dấu đọc tất cả thông báo');
      mutate();
    } catch {
      message.error('Không thể đánh dấu đọc tất cả');
    }
  };

  const handleClickItem = async (item: NotificationItem) => {
    if (!item.IsRead) {
      handleMarkAsRead(item.id);
    }
    setOpen(false);
    if (item.ActionUrl) {
      router.push(item.ActionUrl);
    }
  };

  const popoverContent = (
    <div className="w-80 sm:w-96 max-h-[460px] flex flex-col">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-1">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-gray-800">Thông báo</span>
          {unreadCount > 0 && (
            <span className="bg-red-50 text-red-600 text-xs px-2 py-0.5 rounded-full font-medium">
              {unreadCount} mới
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            type="link"
            size="small"
            icon={<CheckCircleOutlined />}
            onClick={handleMarkAllAsRead}
            className="text-xs text-blue-600 p-0 hover:text-blue-700"
          >
            Đánh dấu đã đọc
          </Button>
        )}
      </div>

      <div className="overflow-y-auto flex-1 max-h-[380px] custom-scrollbar">
        {notifications.length === 0 ? (
          <div className="py-8">
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có thông báo nào" />
          </div>
        ) : (
          <List
            dataSource={notifications}
            renderItem={(item) => (
              <div
                key={item.id}
                onClick={() => handleClickItem(item)}
                className={`p-3 rounded-lg cursor-pointer transition-all duration-150 mb-1 flex items-start justify-between gap-2 ${
                  item.IsRead
                    ? 'bg-transparent hover:bg-gray-50 text-gray-600'
                    : 'bg-blue-50/60 hover:bg-blue-50 text-gray-900 border-l-4 border-blue-500'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    {!item.IsRead && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 inline-block" />
                    )}
                    <div className="font-medium text-xs sm:text-sm text-gray-800 truncate">
                      {item.Title}
                    </div>
                  </div>
                  {item.Message && (
                    <div className="text-xs text-gray-500 line-clamp-2 mb-1 leading-relaxed">
                      {item.Message}
                    </div>
                  )}
                  <div className="text-[11px] text-gray-400">
                    {dayjs(item.CreatedAt).fromNow()}
                  </div>
                </div>

                {!item.IsRead && (
                  <Tooltip title="Đánh dấu đã đọc">
                    <Button
                      type="text"
                      size="small"
                      icon={<CheckOutlined className="text-xs text-gray-400 hover:text-blue-600" />}
                      onClick={(e) => handleMarkAsRead(item.id, e)}
                      className="shrink-0"
                    />
                  </Tooltip>
                )}
              </div>
            )}
          />
        )}
      </div>
    </div>
  );

  return (
    <Popover
      content={popoverContent}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
      overlayClassName="notification-popover"
    >
      <div className="cursor-pointer p-2 rounded-full hover:bg-slate-800 transition-colors flex items-center justify-center">
        <Badge count={unreadCount} overflowCount={99} size="small" offset={[2, -2]}>
          <BellOutlined className="text-xl text-slate-200 hover:text-white" />
        </Badge>
      </div>
    </Popover>
  );
}
