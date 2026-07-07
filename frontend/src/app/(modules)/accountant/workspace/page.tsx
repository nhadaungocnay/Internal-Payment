'use client';

import React, { useState, useEffect } from 'react';
import { Card, Typography, message, Tag, Space, Avatar, Button } from 'antd';
import { CheckCircleOutlined, ClockCircleOutlined, UnorderedListOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

const { Title, Text } = Typography;

export default function AccountantWorkspacePage() {
  const [tasks, setTasks] = useState({
    todo: [],
    inProgress: [],
    done: []
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      // Mock data since we haven't fully implemented the dispatcher backend yet.
      // In a real scenario, this would call GET /v1/advance-payment/accountant-tasks
      const res = await api.get('/v1/advance-payment/payments');
      const allTasks = res.data.data;
      
      setTasks({
        todo: allTasks.filter((t: any) => t.TransactionNode?.StatusCode === 'PENDING'),
        inProgress: allTasks.filter((t: any) => t.TransactionNode?.StatusCode === 'ACCOUNTING'),
        done: allTasks.filter((t: any) => t.TransactionNode?.StatusCode === 'APPROVED' || t.TransactionNode?.StatusCode === 'COMPLETED'),
      });
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải danh sách công việc');
    } finally {
      setLoading(false);
    }
  };

  const KanbanColumn = ({ title, items, color, icon }: any) => (
    <div className="bg-gray-50 rounded-lg p-4 h-full min-h-[600px] border">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h3 className="font-bold text-lg mb-0">{title}</h3>
        <Tag color={color} className="ml-auto">{items.length}</Tag>
      </div>
      
      <div className="flex flex-col gap-3">
        {items.map((item: any) => (
          <Card key={item.id} size="small" hoverable className="shadow-sm border-l-4" style={{ borderLeftColor: color === 'blue' ? '#1890ff' : color === 'orange' ? '#faad14' : '#52c41a' }}>
            <div className="flex justify-between items-start mb-2">
              <Text strong className="truncate max-w-[200px]">{item.TransactionNode?.TransactionSEQ}</Text>
              <Tag color={item.AdvanceClearingTransaction ? "blue" : "green"}>
                {item.AdvanceClearingTransaction ? "Hoàn ứng" : "Thanh toán"}
              </Tag>
            </div>
            <p className="text-gray-600 text-sm mb-2 line-clamp-2">{item.Title}</p>
            <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100">
              <Text className="text-red-500 font-bold">{item.TotalAmount?.toLocaleString()} VNĐ</Text>
              <Button size="small" type="link">Xử lý</Button>
            </div>
          </Card>
        ))}
        {items.length === 0 && (
          <div className="text-center py-10 text-gray-400 border-2 border-dashed border-gray-200 rounded">
            Không có công việc
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="p-6 h-[calc(100vh-64px)] overflow-hidden flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <Title level={2} style={{ margin: 0 }}>Không gian làm việc Kế toán</Title>
        <Space>
          <Button onClick={fetchTasks} loading={loading}>Làm mới</Button>
        </Space>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1 overflow-y-auto pb-4">
        <KanbanColumn 
          title="Chờ phân công / Tiếp nhận" 
          items={tasks.todo} 
          color="blue" 
          icon={<UnorderedListOutlined className="text-blue-500 text-lg" />} 
        />
        <KanbanColumn 
          title="Đang xử lý chứng từ" 
          items={tasks.inProgress} 
          color="orange" 
          icon={<ClockCircleOutlined className="text-orange-500 text-lg" />} 
        />
        <KanbanColumn 
          title="Đã hoàn tất thanh toán" 
          items={tasks.done} 
          color="green" 
          icon={<CheckCircleOutlined className="text-green-500 text-lg" />} 
        />
      </div>
    </div>
  );
}
