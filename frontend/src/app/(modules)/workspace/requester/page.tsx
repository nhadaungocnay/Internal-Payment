'use client';

import React from 'react';
import Card from 'antd/es/card';
import Typography from 'antd/es/typography';
import Button from 'antd/es/button';
import Tag from 'antd/es/tag';
import Space from 'antd/es/space';
import List from 'antd/es/list';
import Steps from 'antd/es/steps';
import Progress from 'antd/es/progress';
import Statistic from 'antd/es/statistic';
import Table from 'antd/es/table';
import {
  WarningOutlined,
  PlusCircleOutlined,
  ArrowRightOutlined,
  FileTextOutlined,
  DollarCircleOutlined,
  HistoryOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';

const { Title, Text } = Typography;

export default function RequesterWorkspacePage() {
  const router = useRouter();

  // MOCK DATA
  const needAttentionItems = [
    { 
      key: 'REQ-2026-002',
      id: 'fec00000-0000-0000-0000-000000000001', 
      code: 'REQ-2026-002',
      title: 'Thanh toán tiền khách sạn công tác HN', 
      status: 'Từ chối', 
      amount: 10000000,
      pendingTime: '2 Ngày 3h' 
    },
  ];

  const pendingItems = [
    {
      key: 'REQ-2026-004',
      id: 'fec00000-0000-0000-0000-000000000001',
      code: 'REQ-2026-004',
      title: 'Tạm ứng mua thiết bị văn phòng',
      status: 'Chờ phê duyệt',
      amount: 50000000,
      currentHolder: 'Nguyễn Văn A',
      pendingTime: '5 ngày 20h',
    },
    {
      key: 'REQ-2026-005',
      id: 'fec00000-0000-0000-0000-000000000001',
      code: 'REQ-2026-005',
      title: 'Thanh toán cước Internet tháng 7',
      status: 'Chờ chi tiền',
      amount: 1200000,
      currentHolder: 'Phòng Kế Toán',
      pendingTime: '1 ngày 2h',
    },
  ];

  // COLUMNS DEFINITION
  const attentionColumns = [
    {
      title: 'Giao dịch',
      dataIndex: 'transaction',
      key: 'transaction',
      render: (_: any, record: any) => (
        <div className="flex flex-col">
          <Text strong className="text-blue-600">{record.code || record.id}</Text>
          <Text type="secondary" className="text-xs">{record.title}</Text>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag color="error">{status}</Tag>,
    },
    {
      title: 'Tổng cộng',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => <Text strong className="text-red-600">{amount.toLocaleString()} đ</Text>,
    },
    {
      title: 'Chờ xử lý',
      dataIndex: 'pendingTime',
      key: 'pendingTime',
      render: (time: string) => (
        <div className="flex items-center gap-1 text-red-500 font-medium">
          <ClockCircleOutlined /> {time}
        </div>
      ),
    },
  ];

  const pendingColumns = [
    {
      title: 'Giao dịch',
      dataIndex: 'transaction',
      key: 'transaction',
      render: (_: any, record: any) => (
        <div className="flex flex-col">
          <Text strong className="text-blue-600">{record.code || record.id}</Text>
          <Text type="secondary" className="text-xs">{record.title}</Text>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => <Tag color="processing">{status}</Tag>,
    },
    {
      title: 'Tổng cộng',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => <Text strong>{amount.toLocaleString()} đ</Text>,
    },
    {
      title: 'Chờ xử lý bởi',
      dataIndex: 'currentHolder',
      key: 'currentHolder',
      render: (holder: string) => (
        <div className="flex items-center gap-1">
          <span className="text-gray-400"><i className="anticon anticon-user"></i></span>
          {holder}
        </div>
      ),
    },
    {
      title: 'Chờ xử lý',
      dataIndex: 'pendingTime',
      key: 'pendingTime',
      render: (time: string) => (
        <div className="flex items-center gap-1 text-orange-500 font-medium">
          <ClockCircleOutlined /> {time}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 h-[calc(100vh-64px)] overflow-y-auto bg-gray-50">
      <div className="flex justify-between items-center mb-6">
        <div>
          <Title level={2} style={{ margin: 0 }}>Không gian làm việc của tôi</Title>
          <Text type="secondary">Xin chào, đây là tổng hợp các yêu cầu của bạn.</Text>
        </div>
        <Space size="middle">
          <Button type="primary" size="large" icon={<PlusCircleOutlined />} onClick={() => router.push('/request/create')}>
            Tạo Đề Nghị Mới
          </Button>
        </Space>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* LỚP TRÁI: DANH SÁCH CÔNG VIỆC CHÍNH */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* CẢNH BÁO ĐỎ */}
          {needAttentionItems.length > 0 && (
            <Card 
              className="border-red-300 shadow-sm overflow-hidden" 
              bodyStyle={{ padding: 0 }}
              title={
                <div className="flex items-center gap-2 text-red-600">
                  <WarningOutlined className="text-xl" />
                  <span className="font-bold text-lg">Cần bạn xử lý ngay</span>
                </div>
              }
            >
              <Table 
                dataSource={needAttentionItems} 
                columns={attentionColumns} 
                pagination={false}
                onRow={(record) => ({
                  onClick: () => router.push(`/request/${record.id}`),
                  className: 'cursor-pointer hover:bg-red-50 transition-colors'
                })}
              />
            </Card>
          )}

          {/* ĐANG CHỜ DUYỆT */}
          <Card 
            title={<span className="font-bold text-lg text-gray-800">Phiếu đang chờ xử lý</span>} 
            className="shadow-sm overflow-hidden border-gray-200"
            bodyStyle={{ padding: 0 }}
          >
            <Table 
              dataSource={pendingItems} 
              columns={pendingColumns} 
              pagination={false}
              onRow={(record) => ({
                onClick: () => router.push(`/request/${record.id}`),
                className: 'cursor-pointer hover:bg-blue-50 transition-colors'
              })}
            />
          </Card>
        </div>

        {/* LỚP PHẢI: THÔNG TIN PHỤ & TẠO NHANH */}
        <div className="space-y-6">
          
          {/* QUICK ACTIONS */}
          <Card title={<span className="font-bold">Tạo nhanh</span>} className="shadow-sm border-gray-200">
            <div className="flex flex-col gap-3">
              <Button block size="large" icon={<FileTextOutlined />} className="text-left flex items-center justify-start h-12 hover:border-blue-500 hover:text-blue-500 transition-colors">
                Tạo Đề nghị Thanh toán
              </Button>
              <Button block size="large" icon={<DollarCircleOutlined />} className="text-left flex items-center justify-start h-12 hover:border-blue-500 hover:text-blue-500 transition-colors">
                Tạo Tạm ứng công tác
              </Button>
              <Button block size="large" icon={<HistoryOutlined />} className="text-left flex items-center justify-start h-12 hover:border-blue-500 hover:text-blue-500 transition-colors">
                Tạo Đề nghị Hoàn ứng
              </Button>
            </div>
          </Card>

          {/* THỐNG KÊ CÁ NHÂN */}
          <Card title={<span className="font-bold">Tổng quan cá nhân</span>} className="shadow-sm border-gray-200">
            <div className="flex flex-col gap-6">
              <Statistic 
                title="Dư nợ tạm ứng chưa hoàn" 
                value={5000000} 
                suffix="VNĐ"
                valueStyle={{ color: '#cf1322', fontWeight: 'bold' }} 
              />
              
              <div>
                <div className="flex justify-between mb-1">
                  <Text type="secondary">Hạn mức công tác (Tháng)</Text>
                  <Text strong>70%</Text>
                </div>
                <Progress percent={70} status="active" strokeColor="#1890ff" />
                <Text className="text-xs text-gray-400 mt-1">Đã tiêu 7.000.000 / 10.000.000 VNĐ</Text>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
