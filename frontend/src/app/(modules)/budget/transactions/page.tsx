'use client';

import React, { useEffect, useState } from 'react';
import { Table, Card, Space, Input, Button, Drawer, Form, Select, DatePicker } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { FilterOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

const { Option } = Select;

export default function BudgetTransactionsPage() {
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const [periods, setPeriods] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);

  const [filterParams, setFilterParams] = useState<any>({ page: 1, limit: 20 });
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterForm] = Form.useForm();

  useEffect(() => {
    fetchMasterData();
  }, []);

  useEffect(() => {
    fetchData(filterParams);
  }, [filterParams]);

  const fetchMasterData = async () => {
    try {
      const [pRes, bRes] = await Promise.all([
        api.get('/v1/budgets/master/periods'),
        api.get('/v1/budgets')
      ]);
      setPeriods(pRes.data);
      setBudgets(bRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async (params: any) => {
    try {
      setLoading(true);
      const res = await api.get('/v1/budget-transactions', { params });
      setData(res.data.data);
      setTotal(res.data.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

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
        const sign = record.Calculation === '-' ? '-' : '+';
        const color = record.Calculation === '-' ? 'text-red-600' : 'text-green-600';
        return <strong className={color}>{sign}{num.toLocaleString()} đ</strong>;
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
