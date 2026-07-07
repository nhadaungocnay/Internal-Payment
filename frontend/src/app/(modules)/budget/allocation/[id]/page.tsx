'use client';

import React, { useEffect, useState } from 'react';
import { Card, Table, Descriptions, Progress, Tag, Button } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';

export default function BudgetPeriodDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [periodData, setPeriodData] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      fetchDetail();
    }
  }, [id]);

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const [bpRes, txRes, bRes, pRes, eRes] = await Promise.all([
        api.get(`/v1/budgets/periods/${id}`),
        api.get('/v1/budget-transactions', { params: { budgetPeriodId: id, limit: 1000 } }),
        api.get('/v1/budgets'),
        api.get('/v1/budgets/master/periods'),
        api.get('/org/employees')
      ]);

      setPeriodData(bpRes.data);
      setTransactions(txRes.data.data);
      setBudgets(bRes.data);
      setPeriods(pRes.data);
      setEmployees(eRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (!periodData) return <div className="p-8">Loading...</div>;

  const allocated = Number(periodData.AllocatedAmount || 0);
  const adjustment = Number(periodData.AdjustmentAmount || 0);
  const totalFund = allocated + adjustment;
  const encumbered = Number(periodData.EncumberedAmount || 0);
  const expended = Number(periodData.ExpendedAmount || 0);
  const available = totalFund - encumbered - expended;

  const encumberedPct = totalFund > 0 ? (encumbered / totalFund) * 100 : 0;
  const expendedPct = totalFund > 0 ? (expended / totalFund) * 100 : 0;
  const availablePct = totalFund > 0 ? (available / totalFund) * 100 : 0;

  const columns: ColumnsType<any> = [
    { title: 'Ngày giao dịch', dataIndex: 'TransactionDate', render: (val) => new Date(val).toLocaleString() },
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
        let color = 'default';
        if (val === 'HOLD') color = 'warning';
        if (val === 'COMMITTED') color = 'success';
        if (val === 'CANCELLED') color = 'error';
        return <Tag color={color}>{val}</Tag>;
      }
    }
  ];

  return (
    <div>
      <div className="flex items-center gap-4 mb-4">
        <Button icon={<ArrowLeftOutlined />} onClick={() => router.back()} />
        <h1 className="text-2xl font-semibold mb-0">Chi tiết Phân bổ Ngân sách</h1>
      </div>

      <Card title="Thông tin tổng quan" className="mb-6">
        <Descriptions column={2} bordered size="small">
          <Descriptions.Item label="Quỹ">{budgets.find((b: any) => b.id === periodData.BudgetID)?.BudgetName || periodData.BudgetID}</Descriptions.Item>
          <Descriptions.Item label="Kỳ">{periods.find((p: any) => p.id === periodData.PeriodID)?.PeriodName || periodData.PeriodID}</Descriptions.Item>
          <Descriptions.Item label="Ngày Bắt đầu">{periodData.BeginDate}</Descriptions.Item>
          <Descriptions.Item label="Ngày Kết thúc">{periodData.EndDate}</Descriptions.Item>
          <Descriptions.Item label="Người quản lý">{employees.find((e: any) => e.id === periodData.BudgetManagerID)?.EmployeeName || periodData.BudgetManagerID}</Descriptions.Item>
          <Descriptions.Item label="Chính sách vượt NS">
            <Tag color="blue">{periodData.OverBudgetPolicy}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Tiền Cấp phát">{allocated.toLocaleString()} đ</Descriptions.Item>
          <Descriptions.Item label="Điều chỉnh">{adjustment.toLocaleString()} đ</Descriptions.Item>
          <Descriptions.Item label="Đang Giữ chỗ">{encumbered.toLocaleString()} đ</Descriptions.Item>
          <Descriptions.Item label="Đã Chi">{expended.toLocaleString()} đ</Descriptions.Item>
          <Descriptions.Item label="Khả dụng">
            <span className={available < 0 ? 'text-red-600 font-semibold' : 'text-blue-600 font-semibold'}>
              {available.toLocaleString()} đ
            </span>
          </Descriptions.Item>
        </Descriptions>

        <div className="mt-8 px-4">
          <h3 className="font-semibold text-lg mb-4">Tiến độ sử dụng ngân sách</h3>
          <div className="flex justify-between mb-2 font-medium">
            <span>Tổng vốn: {totalFund.toLocaleString()} đ</span>
            <span className={available < 0 ? 'text-red-600' : 'text-blue-600'}>Khả dụng: {available.toLocaleString()} đ</span>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-5 flex overflow-hidden my-3">
            {expendedPct > 0 && <div style={{ width: `${expendedPct}%` }} className="bg-green-500 h-full" title={`Đã chi: ${expended.toLocaleString()} đ`} />}
            {encumberedPct > 0 && <div style={{ width: `${encumberedPct}%` }} className="bg-yellow-500 h-full" title={`Đang giữ chỗ: ${encumbered.toLocaleString()} đ`} />}
            {availablePct > 0 && <div style={{ width: `${availablePct}%` }} className="bg-gray-300 h-full" title={`Khả dụng: ${available.toLocaleString()} đ`} />}
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <div>
              <span className="inline-block w-3 h-3 bg-green-500 mr-1 rounded-sm"></span> Đã chi ({expended.toLocaleString()})
            </div>
            <div>
              <span className="inline-block w-3 h-3 bg-yellow-500 mr-1 rounded-sm"></span> Đang giữ chỗ ({encumbered.toLocaleString()})
            </div>
            <div>
              <span className="inline-block w-3 h-3 bg-gray-200 mr-1 rounded-sm"></span> Khả dụng ({available.toLocaleString()})
            </div>
          </div>
        </div>
      </Card>

      <Card title="Sổ phụ Giao dịch (Ledger)">
        <Table 
          columns={columns} 
          dataSource={transactions} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 50 }}
        />
      </Card>
    </div>
  );
}
