'use client';

import React, { useState, useEffect } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import Popconfirm from 'antd/es/popconfirm';
import Tag from 'antd/es/tag';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import DynamicFilter, { FilterFieldConfig } from '@/components/shared/DynamicFilter/DynamicFilter';
import { safeJsonParse } from '@/lib/json';

function getPeriodName(periods: any[], id: string): string {
  const p = periods.find(x => x.id === id);
  if (!p) return id?.substring(0, 8) + '...' || 'N/A';
  return p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`;
}

export default function BudgetChangeListPage() {
  const { formatCurrency } = useSystemFormatter();
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [filterParams, setFilterParams] = useState<any>({ search: '', page: 1, limit: 10, filters: '' });
  const [changeFilterConfig, setChangeFilterConfig] = useState<FilterFieldConfig[]>([]);
  const router = useRouter();

  useEffect(() => {
    const fetchFilterConfig = async () => {
      try {
        const res = await api.get('/v1/system-config/BUDGET_CHANGE_FILTER');
        const configStr = res?.data?.ConfigValue || res?.data?.data?.ConfigValue;
        if (configStr) {
          setChangeFilterConfig(safeJsonParse<FilterFieldConfig[]>(configStr, []));
        }
      } catch (err) {
        console.error('Failed to load filter config', err);
      }
    };
    fetchFilterConfig();
  }, []);

  const qs = new URLSearchParams(
    Object.entries(filterParams).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const [changes, setChanges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<any[]>([]);

  const fetchChanges = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/v1/budgets/changes?${qs}`);
      setChanges(res.data?.data || res.data || []);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Lỗi tải danh sách điều chỉnh');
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
    fetchChanges();
  }, [qs]);

  const handleBulkDelete = async () => {
    try {
      await api.post('/v1/budgets/changes/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các yêu cầu điều chỉnh');
      setSelectedRowKeys([]);
      fetchChanges();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Lỗi khi xóa';
      message.error(errorMessage);
    }
  };

  const columns = [
    { title: 'Mã giao dịch', dataIndex: 'TransactionSEQ', key: 'TransactionSEQ' },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { title: 'Trạng thái', key: 'Status', render: (_: any, record: any) => {
      const statusCode = record.transactionNode?.StatusCode || record?.Status || 'N/A';
      const statusName = record.transactionNode?.StatusName || statusCode;
      const color = statusCode === 'APPROVED' ? 'green' : statusCode === 'DRAFT' ? 'default' : statusCode === 'REJECTED' ? 'red' : 'blue';
      return <Tag color={color}>{statusName}</Tag>;
    }},
    { title: 'Ngân sách', key: 'BudgetPeriodID', render: (_: any, record: any) => getPeriodName(periods, record.BudgetPeriodID) },
    { title: 'Tổng điều chỉnh', key: 'TotalAmount', render: (_: any, record: any) => {
      if (!record.details || record.details.length === 0) return '0';
      const total = record.details.reduce((sum: number, d: any) => {
        const val = Number(d.Amount || 0);
        return sum + (d.Calculation === '-' ? -val : val);
      }, 0);
      const formatted = formatCurrency(Math.abs(total));
      const sign = total < 0 ? '- ' : '+ ';
      return <span className={total < 0 ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>{sign}{formatted}</span>;
    }},
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Danh sách Điều chỉnh Ngân sách</h1>
        <Space>
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Delete ${selectedRowKeys.length} selected items?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <DynamicFilter 
            config={changeFilterConfig} 
            onChange={(filters) => {
              setFilterParams((prev: any) => {
                if (prev.filters === filters) return prev;
                return { ...prev, filters, page: 1 };
              });
            }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/budget/changes/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={changes} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          onRow={(record) => ({
            onClick: () => {
              const target = record.TransactionSEQ || record.transactionNode?.TransactionSEQ || record.id;
              router.push(`/budget/changes/${target}`);
            },
            style: { cursor: 'pointer' },
          })}
        />
      </Card>
    </div>
  );
}
