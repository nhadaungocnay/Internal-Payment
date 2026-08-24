'use client';

import React, { useEffect, useState } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Button from 'antd/es/button';
import Drawer from 'antd/es/drawer';
import Form from 'antd/es/form';
import Select from 'antd/es/select';
import DatePicker from 'antd/es/date-picker';
import type { ColumnsType } from 'antd/es/table';
import { FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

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

  const { data: resData, isLoading: loading } = useSWR<any>(
    `/v1/budget-transactions?${qs}`,
    fetcher
  );
  
  const data = resData?.data || [];
  const total = resData?.total || 0;

  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/master/periods', fetcher);
  const { data: budgets = [] } = useSWR<any[]>('/v1/budgets', fetcher);

  const columns: ColumnsType<any> = [
    { title: 'Ngày GD', dataIndex: 'TransactionDate', render: (val) => new Date(val).toLocaleString() },
    { 
      title: 'Kỳ / Quỹ', 
      render: (_, record) => {
        const bp = record.BudgetPeriod || {};
        const p = periods.find(x => x.id === bp.PeriodID);
        const b = budgets.find(x => x.id === bp.BudgetID);
        return (
          <div>
            <div className="font-semibold">{b ? b.BudgetName : bp.BudgetID}</div>
            <div className="text-xs text-gray-500">{p ? p.PeriodName : bp.PeriodID}</div>
          </div>
        );
      }
    },
    { title: 'Chứng từ (Ref)', dataIndex: 'ReferenceID' },
    { 
      title: 'Số tiền', 
      dataIndex: 'Amount', 
      align: 'right',
      render: (val, record) => {
        const num = Number(val);
        if (record.Status === 'CANCELLED') {
          return <strong className="text-gray-400 line-through">{formatCurrency(num)}</strong>;
        }
        // Backend `Calculation` means bucket math (+/- bucket), NOT cashflow.
        // REFUND_ADVANCE money-back -> show + green; expense/commit/hold -> - red.
        const isInflow = record.Status === 'REFUND_ADVANCE' || (record.Status === 'ADJUSTED' && record.Calculation === '+');
        const sign = isInflow ? '+' : '-';
        const color = isInflow ? 'text-green-600' : 'text-red-600';
        return <strong className={color}>{sign}{formatCurrency(num)}</strong>;
      }
    },
    { 
      title: 'Trạng thái', 
      dataIndex: 'Status',
      render: (val) => {
        let color = 'gray';
        if (val === 'HOLD') color = 'orange';
        if (val === 'COMMITTED') color = 'green';
        if (val === 'CANCELLED') color = 'red';
        return <span style={{ color, fontWeight: 500 }}>{val}</span>;
      }
    }
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold mb-0">Sổ cái Ngân sách (Ledger)</h1>
        <Space>
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
        </Space>
      </div>

      <Card>
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey="id" 
          loading={loading}
          pagination={{ 
            current: filterParams.page, 
            pageSize: filterParams.limit, 
            total,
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
