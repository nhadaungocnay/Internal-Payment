'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import message from 'antd/es/message';
import Tag from 'antd/es/tag';
import { PlusOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

export default function AdvanceListPage() {
  const router = useRouter();
  const { formatDateTime } = useSystemFormatter();
  
  const [filterParams, setFilterParams] = useState({ search: '', page: 1, limit: 10 });

  const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: res, error, isLoading: loading, mutate: fetchAdvances } = useSWR<any>(
    `/v1/advance-payment/advances?${qs}`,
    fetcher
  );

  const data: any[] = res?.data || [];
  const total = res?.total || 0;

  if (error) {
    message.error(error.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }

  

  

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
      title: 'Trạng thái', 
      dataIndex: ['TransactionNode', 'WorkflowStatusNode', 'StatusName'], 
      key: 'StatusName',
      render: (val: string) => <Tag color="blue">{val || 'N/A'}</Tag>
    },
    {
      title: 'Ngân sách',
      dataIndex: ['BudgetPeriod', 'PeriodName'],
      key: 'BudgetPeriod',
      render: (val: string) => val ? val : 'Không có'
    },
    { 
      title: 'Tạm ứng', 
      dataIndex: 'AdvanceAmount', 
      key: 'AdvanceAmount',
      render: (val: number) => val ? val.toLocaleString() + ' VNĐ' : '0 VNĐ'
    },
    { 
      title: 'Chờ hoàn ứng', 
      dataIndex: 'RemainingClearingAmount', 
      key: 'RemainingClearingAmount',
      render: (val: number) => (
        <span className={val > 0 ? "text-red-500 font-bold" : "text-green-500"}>
          {val ? val.toLocaleString() + ' VNĐ' : '0 VNĐ'}
        </span>
      )
    },
    {
      title: 'Chờ xử lý bởi',
      dataIndex: ['TransactionNode', 'CurrentAssignee', 'FullName'],
      key: 'CurrentAssignee',
      render: (val: string) => val ? val : 'N/A'
    },
    {
      title: 'Cây phê duyệt',
      dataIndex: ['TransactionNode', 'ApprovalTree', 'TreeName'],
      key: 'ApprovalTree',
      render: (val: string) => val ? val : 'N/A'
    }
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Danh sách Tạm ứng</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm phiếu tạm ứng..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val, page: 1 })} 
            allowClear 
            enterButton={<SearchOutlined />}
            style={{ width: 300 }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/advance-payment/advance/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card className="shadow-sm">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id"
          loading={loading}
          pagination={{ current: filterParams.page, pageSize: filterParams.limit, total }}
          onChange={handleTableChange}
          scroll={{ x: 1200 }}
          onRow={(record) => ({
            onClick: () => router.push(`/advance-payment/advance/${record.id}`),
            className: "cursor-pointer hover:bg-gray-50",
          })}
        />
      </Card>
    </div>
  );
}
