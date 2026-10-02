'use client';

import React, { useState, useEffect } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import Tag from 'antd/es/tag';
import { PlusOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import DynamicFilter, { FilterFieldConfig } from '@/components/shared/DynamicFilter/DynamicFilter';
import { safeJsonParse } from '@/lib/json';

function getPeriodName(periods: any[], id: string): string {
  const p = periods.find(x => x.id === id);
  if (!p) return id?.substring(0, 8) + '...' || 'N/A';
  return p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`;
}

export default function BudgetTransferListPage() {
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [filterParams, setFilterParams] = useState<any>({ search: '', page: 1, limit: 10, filters: '' });
  const [transferFilterConfig, setTransferFilterConfig] = useState<FilterFieldConfig[]>([]);
  const router = useRouter();

  useEffect(() => {
    const fetchFilterConfig = async () => {
      try {
        const res = await api.get('/v1/system-config/BUDGET_TRANSFER_FILTER');
        const configStr = res?.data?.ConfigValue || res?.data?.data?.ConfigValue;
        if (configStr) {
          setTransferFilterConfig(safeJsonParse<FilterFieldConfig[]>(configStr, []));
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

  const [transfers, setTransfers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<any[]>([]);

  const fetchTransfers = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/v1/budgets/transfers?${qs}`);
      setTransfers(res.data?.data || res.data || []);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Lỗi khi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const fetchPeriods = async () => {
    try {
      const res = await api.get('/v1/budgets/periods');
      setPeriods(res.data?.data || res.data || []);
    } catch {}
  };

  useEffect(() => {
    fetchPeriods();
  }, []);

  useEffect(() => {
    fetchTransfers();
  }, [qs]);

  const columns = [
    { title: 'Mã giao dịch', key: 'TransactionSEQ', render: (_: any, record: any) => record.transactionNode?.TransactionSEQ || 'N/A' },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { title: 'Trạng thái', key: 'Status', render: (_: any, record: any) => {
      const statusCode = record.transactionNode?.StatusCode || 'N/A';
      const statusName = record.transactionNode?.StatusName || statusCode;
      const color = statusCode === 'APPROVED' ? 'green' : statusCode === 'DRAFT' ? 'default' : statusCode === 'REJECTED' ? 'red' : 'blue';
      return <Tag color={color}>{statusName}</Tag>;
    }},
    { title: 'Ngân sách nguồn', key: 'SourceBudgetPeriodID', render: (_: any, record: any) => getPeriodName(periods, record.SourceBudgetPeriodID) },
    { title: 'Ngân sách đích', key: 'DestinationBudgetPeriodID', render: (_: any, record: any) => getPeriodName(periods, record.DestinationBudgetPeriodID) },
    { title: 'Tổng tiền chuyển', dataIndex: 'SourceAmount', key: 'SourceAmount', render: (val: any) => <span className="tabular-nums">{`${val}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}</span>, className: 'text-right' },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Danh sách Điều chuyển Ngân sách</h1>
        <Space>
          <DynamicFilter 
            config={transferFilterConfig} 
            onChange={(filters) => {
              setFilterParams((prev: any) => {
                if (prev.filters === filters) return prev;
                return { ...prev, filters, page: 1 };
              });
            }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/budget/transfers/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={transfers} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          onRow={(record) => ({
            onClick: () => {
              const target = record.TransactionSEQ || record.transactionNode?.TransactionSEQ || record.id;
              router.push(`/budget/transfers/${target}`);
            },
            style: { cursor: 'pointer' },
          })}
        />
      </Card>
    </div>
  );
}
