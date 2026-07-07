'use client';

import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Input, Card, message, Tag } from 'antd';
import { PlusOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';

export default function PaymentListPage() {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [filterParams, setFilterParams] = useState({ search: '', page: 1, limit: 10 });

  const fetchPayments = async (params = filterParams) => {
    setLoading(true);
    try {
      const res = await api.get('/v1/advance-payment/payments', { params });
      setData(res.data.data);
      setTotal(res.data.total);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách thanh toán');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments(filterParams);
  }, [filterParams]);

  const handleTableChange = (pagination: any) => {
    setFilterParams({ ...filterParams, page: pagination.current, limit: pagination.pageSize });
  };

  const columns = [
    { 
      title: 'Mã số', 
      dataIndex: ['TransactionNode', 'TransactionSEQ'], 
      key: 'TransactionSEQ' 
    },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { 
      title: 'Mã Tờ trình tham chiếu', 
      dataIndex: ['Request', 'TransactionNode', 'TransactionSEQ'], 
      key: 'RequestSEQ',
      render: (val: string, record: any) => val ? val : 'Không có'
    },
    { 
      title: 'Tổng Thanh toán', 
      dataIndex: 'TotalAmount', 
      key: 'TotalAmount',
      render: (val: number) => val ? val.toLocaleString() + ' VNĐ' : '0 VNĐ'
    },
    { 
      title: 'Tổng Cấn trừ', 
      dataIndex: 'ClearingAmount', 
      key: 'ClearingAmount',
      render: (val: number) => (
        <span className="text-gray-500 font-bold">
          {val ? val.toLocaleString() + ' VNĐ' : '0 VNĐ'}
        </span>
      )
    },
    { 
      title: 'Số tiền Kế toán duyệt', 
      dataIndex: 'AccountantAmount', 
      key: 'AccountantAmount',
      render: (val: number) => val ? val.toLocaleString() + ' VNĐ' : 'Chưa duyệt'
    },
    { 
      title: 'Trạng thái', 
      dataIndex: ['TransactionNode', 'StatusName'], 
      key: 'StatusName',
      render: (val: string) => <Tag color="blue">{val || 'N/A'}</Tag>
    },
    { 
      title: 'Ngày tạo', 
      dataIndex: 'CreatedAt', 
      key: 'CreatedAt',
      render: (val: string) => val ? dayjs(val).format('DD/MM/YYYY HH:mm') : ''
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button 
            icon={<EyeOutlined />} 
            onClick={() => router.push(`/advance-payment/payment/${record.id}`)}
            title="Chi tiết" 
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Danh sách Thanh toán & Hoàn ứng</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm phiếu thanh toán..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val, page: 1 })} 
            allowClear 
            enterButton={<SearchOutlined />}
            style={{ width: 300 }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/advance-payment/payment/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card className="shadow-sm">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey={(record) => record.id}
          loading={loading}
          pagination={{ current: filterParams.page, pageSize: filterParams.limit, total }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
        />
      </Card>
    </div>
  );
}
