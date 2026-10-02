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
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import DynamicFilter, { FilterFieldConfig } from '@/components/shared/DynamicFilter/DynamicFilter';
import { safeJsonParse } from '@/lib/json';

interface RefundRow {
  id: string;
  Title?: string;
  Amount?: number;
  CreatedAt?: string;
  Advance?: {
    Title?: string;
    TransactionNode?: { TransactionSEQ?: string };
  };
  Requester?: { EmployeeName?: string };
  TransactionNode?: {
    TransactionSEQ?: string;
    StatusName?: string;
    WorkflowStatusNode?: {
      Status?: {
        Category?: {
          BackgroundColor?: string;
          BorderColor?: string;
          TextColor?: string;
        };
      };
    };
  };
}

export default function AdvanceRefundListPage() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const { formatDateTime } = useSystemFormatter();
  const [data, setData] = useState<RefundRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [filterParams, setFilterParams] = useState({ search: '', page: 1, limit: 10, filters: '' });
  const [refundFilterConfig, setRefundFilterConfig] = useState<FilterFieldConfig[]>([]);

  useEffect(() => {
    const fetchFilterConfig = async () => {
      try {
        let res;
        try {
          res = await api.get('/v1/system-config/ADVANCE_REFUND_FILTER');
        } catch (err) {
          const e = err as { response?: { status?: number } };
          if (e.response?.status === 404) {
            // Fallback for un-restarted backend
            res = await api.get('/system-config/ADVANCE_REFUND_FILTER');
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
          setRefundFilterConfig(safeJsonParse<FilterFieldConfig[]>(configStr, []));
        } else {
          console.error('ConfigValue not found in response:', res?.data);
        }
      } catch (err) {
        console.error('Failed to load filter config', err);
      }
    };
    fetchFilterConfig();
  }, []);

  const fetchRefunds = async (params = filterParams) => {
    setLoading(true);
    try {
      const res = await api.get('/v1/advance-refund', { params });
      setData(res.data.data || res.data);
      setTotal(res.data.total || 0);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Không thể tải danh sách phiếu thu hồi tạm ứng');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRefunds(filterParams);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterParams]);

  const handleTableChange = (pagination: { current?: number; pageSize?: number }) => {
  const { formatCurrency } = useSystemFormatter();
    setFilterParams({ ...filterParams, page: pagination.current || 1, limit: pagination.pageSize || 10 });
  };

  const columns = [
    {
      title: 'Mã số',
      dataIndex: ['TransactionNode', 'TransactionSEQ'],
      key: 'TransactionSEQ',
      render: (val: string) => val || '—',
    },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    {
      title: 'Phiếu tạm ứng',
      dataIndex: ['Advance', 'Title'],
      key: 'AdvanceTitle',
      render: (val: string, record: RefundRow) => {
        const seq = record.Advance?.TransactionNode?.TransactionSEQ;
        return seq ? `${seq} — ${val || ''}` : (val || 'N/A');
      },
    },
    {
      title: 'Số tiền',
      dataIndex: 'Amount',
      key: 'Amount',
      render: (val: number) => <span className="tabular-nums">{formatCurrency(Number(val || 0))}</span>,
    },
    {
      title: 'Trạng thái',
      dataIndex: ['TransactionNode', 'StatusName'],
      key: 'StatusName',
      render: (val: string, record: RefundRow) => {
        const cat = record.TransactionNode?.WorkflowStatusNode?.Status?.Category;
        const statusName = record.TransactionNode?.StatusName || val;
        if (!cat) return <Tag color="blue">{statusName || 'N/A'}</Tag>;
        return (
          <span style={{
            background: cat.BackgroundColor || '#f0f0f0',
            border: `1px solid ${cat.BorderColor || '#d9d9d9'}`,
            color: cat.TextColor || '#000000',
            padding: '2px 8px',
            borderRadius: '4px',
            fontWeight: 600,
            fontSize: '12px'
          }}>
            {statusName || 'N/A'}
          </span>
        );
      }
    },
    {
      title: 'Người đề xuất',
      dataIndex: ['Requester', 'EmployeeName'],
      key: 'RequesterName',
      render: (val: string) => val || 'N/A',
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'CreatedAt',
      key: 'CreatedAt',
      render: (val: string) => (val ? formatDateTime(val) : ''),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Danh sách Phiếu Thu hồi Tạm ứng (Advance Refund)</h1>
        <Space>
          <DynamicFilter
            config={refundFilterConfig}
            onChange={(filters) => {
              setFilterParams(prev => {
                if (prev.filters === filters) return prev;
                return { ...prev, filters, page: 1 };
              });
            }}
          />
          <Input.Search
            placeholder="Tìm kiếm phiếu thu hồi..."
            onSearch={val => setFilterParams({ ...filterParams, search: val, page: 1 })}
            allowClear
            enterButton={<SearchOutlined />}
            style={{ width: 300 }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/advance-refund/create')}>
            Tạo phiếu thu hồi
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
          scroll={{ x: 1100 }}
          onRow={(record) => ({
            onClick: () => {
              const target = record.TransactionNode?.TransactionSEQ || record.id;
              router.push(`/advance-refund/${target}`);
            },
            className: 'cursor-pointer hover:bg-gray-50'
          })}
        />
      </Card>
    </div>
  );
}