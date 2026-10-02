'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import { message } from '@/lib/feedback';
import Tag from 'antd/es/tag';
import { PlusOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import DynamicFilter, { FilterFieldConfig } from '@/components/shared/DynamicFilter/DynamicFilter';
import { safeJsonParse } from '@/lib/json';

export default function AdvanceListPage() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const { formatDateTime } = useSystemFormatter();
  
  const [filterParams, setFilterParams] = useState({ search: '', page: 1, limit: 10, filters: '' });
  const [advanceFilterConfig, setAdvanceFilterConfig] = useState<FilterFieldConfig[]>([]);

  useEffect(() => {
    const fetchFilterConfig = async () => {
      try {
        let res;
        try {
          res = await api.get('/v1/system-config/ADVANCE_FILTER');
        } catch (err) {
          const e = err as { response?: { status?: number } };
          if (e.response?.status === 404) {
            // Fallback for un-restarted backend
            res = await api.get('/system-config/ADVANCE_FILTER');
          } else {
            throw err;
          }
        }

        let configStr = null;
        if (res?.data?.ConfigValue) configStr = res.data.ConfigValue;
        else if (res?.data?.data?.ConfigValue) configStr = res.data.data.ConfigValue;
        else if (res?.data && typeof res.data === 'string') configStr = res.data;
        else if (res?.data?.value) configStr = res.data.value;

        if (configStr) {
          setAdvanceFilterConfig(safeJsonParse<FilterFieldConfig[]>(configStr, []));
        } else {
          console.error('ConfigValue not found in response:', res?.data);
        }
      } catch (err) {
        console.error('Failed to load filter config', err);
      }
    };
    fetchFilterConfig();
  }, []);

  const qs = new URLSearchParams(
    Object.entries(filterParams || {}).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchAdvances = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/v1/advance?${qs}`);
      const resData = res.data?.data || res.data || [];
      setData(Array.isArray(resData) ? resData : resData.data || []);
      setTotal(res.data?.total || res.data?.meta?.total || (Array.isArray(resData) ? resData.length : 0));
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Lỗi khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdvances();
  }, [qs]);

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
      render: (val: number) => formatCurrency(Number(val) || 0)
    },
    { 
      title: 'Chờ hoàn ứng', 
      dataIndex: 'RemainingClearingAmount', 
      key: 'RemainingClearingAmount',
      render: (val: number) => (
        <span className={val > 0 ? "text-red-500 font-bold" : "text-green-500"}>
          {formatCurrency(Number(val) || 0)}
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
          <DynamicFilter 
            config={advanceFilterConfig} 
            onChange={(filters) => {
              setFilterParams(prev => {
                if (prev.filters === filters) return prev;
                return { ...prev, filters, page: 1 };
              });
            }}
          />
          <Input.Search 
            placeholder="Tìm kiếm phiếu tạm ứng..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val, page: 1 })} 
            allowClear 
            enterButton={<SearchOutlined />}
            style={{ width: 300 }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/advance/create')}>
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
            onClick: () => {
              const target = record.TransactionNode?.TransactionSEQ || record.id;
              router.push(`/advance/${target}`);
            },
            className: "cursor-pointer hover:bg-gray-50",
          })}
        />
      </Card>
    </div>
  );
}
