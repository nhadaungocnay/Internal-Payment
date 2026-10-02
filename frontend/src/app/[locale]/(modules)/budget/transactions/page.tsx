'use client';

import React, { useState } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Space from 'antd/es/space';
import Button from 'antd/es/button';
import Drawer from 'antd/es/drawer';
import Form from 'antd/es/form';
import Select from 'antd/es/select';
import type { ColumnsType } from 'antd/es/table';
import { FilterOutlined, ReloadOutlined } from '@ant-design/icons';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import StandardPageHeader from '@/components/shared/StandardPageHeader';

const { Option } = Select;

export default function BudgetTransactionsPage() {
  const { formatCurrency } = useSystemFormatter();

  const [filterParams, setFilterParams] = useState<any>({ page: 1, limit: 20 });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterForm] = Form.useForm();

  const qs = new URLSearchParams(
    Object.entries(filterParams).reduce((acc: Record<string, string>, [key, value]) => {
      if (value) acc[key] = String(value);
      return acc;
    }, {})
  ).toString();

  const { data: resData, isLoading: loading, mutate: refreshData } = useSWR<any>(
    `/v1/budget-transactions?${qs}`,
    fetcher
  );
  
  const data = resData?.data || [];
  const total = resData?.total || 0;

  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/master/periods', fetcher);
  const { data: budgets = [] } = useSWR<any[]>('/v1/budgets', fetcher);

  const columns: ColumnsType<any> = [
    { 
      title: 'Ngày GD', 
      dataIndex: 'TransactionDate', 
      width: 170,
      render: (val) => new Date(val).toLocaleString('vi-VN') 
    },
    { 
      title: 'Kỳ / Quỹ', 
      width: 260,
      render: (_, record) => {
        const bp = record.BudgetPeriod || {};
        const p = periods.find(x => x.id === bp.PeriodID);
        const b = budgets.find(x => x.id === bp.BudgetID);
        return (
          <div>
            <div className="font-semibold text-slate-800">{b ? b.BudgetName : bp.BudgetID}</div>
            <div className="text-xs text-slate-500">{p ? p.PeriodName : bp.PeriodID}</div>
          </div>
        );
      }
    },
    { 
      title: 'Chứng từ (Ref)', 
      dataIndex: 'ReferenceID',
      width: 180,
      render: (val) => <span className="font-mono text-xs font-medium text-slate-600">{val || 'N/A'}</span>
    },
    { 
      title: 'Số tiền', 
      dataIndex: 'Amount', 
      align: 'right',
      width: 170,
      render: (val, record) => {
        const num = Number(val);
        if (record.Status === 'CANCELLED') {
          return <strong className="text-slate-400 line-through tabular-nums">{formatCurrency(num)}</strong>;
        }
        const isInflow = record.Status === 'REFUND_ADVANCE' || (record.Status === 'ADJUSTED' && record.Calculation === '+');
        const sign = isInflow ? '+' : '-';
        const color = isInflow ? 'text-emerald-600' : 'text-rose-600';
        return <strong className={`${color} tabular-nums`}>{sign}{formatCurrency(num)}</strong>;
      }
    },
    { 
      title: 'Trạng thái', 
      dataIndex: 'Status',
      width: 160,
      render: (val) => {
        let color = 'text-slate-600 bg-slate-100 border-slate-200';
        if (val === 'HOLD') color = 'text-amber-700 bg-amber-50 border-amber-200';
        if (val === 'COMMITTED') color = 'text-emerald-700 bg-emerald-50 border-emerald-200';
        if (val === 'CANCELLED') color = 'text-rose-700 bg-rose-50 border-rose-200';
        return <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold border ${color}`}>{val}</span>;
      }
    }
  ];

  return (
    <div className="space-y-4">
      <StandardPageHeader
        title="Sổ cái Ngân sách (Budget Ledger)"
        description="Lịch sử chi tiết tất cả các bút toán giữ chỗ, cam kết chi và hoàn ứng ngân sách"
        badgeCount={total}
        breadcrumbs={[
          { title: 'Trang chủ', href: '/' },
          { title: 'Ngân sách', href: '/budget/list' },
          { title: 'Sổ cái Ngân sách' },
        ]}
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => refreshData()} loading={loading}>
              Làm mới
            </Button>
            <Button icon={<FilterOutlined />} type="primary" onClick={() => setIsFilterOpen(true)}>
              Bộ lọc nâng cao
            </Button>
          </Space>
        }
      />

      <Card styles={{ body: { padding: 0 } }} className="shadow-sm border-slate-100 overflow-hidden">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id" 
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{ 
            current: filterParams.page, 
            pageSize: filterParams.limit, 
            total,
            showSizeChanger: true,
            onChange: (page, limit) => setFilterParams({ ...filterParams, page, limit })
          }}
        />
      </Card>

      <Drawer
        title="Lọc Sổ cái"
        placement="right"
        onClose={() => setIsFilterOpen(false)}
        open={isFilterOpen}
        extra={
          <Space>
            <Button onClick={() => { filterForm.resetFields(); setFilterParams({ page: 1, limit: 20 }); setIsFilterOpen(false); }}>Reset</Button>
            <Button type="primary" onClick={() => { 
              const vals = filterForm.getFieldsValue();
              setFilterParams({ ...filterParams, ...vals, page: 1 }); 
              setIsFilterOpen(false); 
            }}>Áp dụng</Button>
          </Space>
        }
      >
        <Form form={filterForm} layout="vertical">
          <Form.Item name="budgetId" label="Ngân sách (Quỹ)">
            <Select allowClear showSearch optionFilterProp="children">
              {budgets.map(b => <Option key={b.id} value={b.id}>{b.BudgetName}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="periodId" label="Kỳ">
            <Select allowClear showSearch optionFilterProp="children">
              {periods.map(p => <Option key={p.id} value={p.id}>{p.PeriodName}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="status" label="Trạng thái">
            <Select allowClear>
              <Option value="HOLD">HOLD (Giữ chỗ)</Option>
              <Option value="COMMITTED">COMMITTED (Đã chi/Phê duyệt)</Option>
              <Option value="CANCELLED">CANCELLED (Đã hủy)</Option>
            </Select>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
