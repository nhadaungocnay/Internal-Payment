'use client';

import React, { useEffect, useState } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Descriptions from 'antd/es/descriptions';
import Progress from 'antd/es/progress';
import Tag from 'antd/es/tag';
import Button from 'antd/es/button';
import type { ColumnsType } from 'antd/es/table';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

export default function BudgetPeriodDetailPage() {
  const { formatCurrency } = useSystemFormatter();
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { data: periodData } = useSWR<any>(id ? `/v1/budgets/periods/${id}` : null, fetcher);
  const { data: txRes } = useSWR<any>(id ? `/v1/budget-transactions?budgetPeriodId=${id}&limit=1000` : null, fetcher);
  const { data: budgets = [] } = useSWR<any[]>('/v1/budgets', fetcher);
  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/master/periods', fetcher);
  const { data: employees = [] } = useSWR<any[]>('/org/employees', fetcher);
  
  const transactions = txRes?.data || [];
  const loading = !periodData;



  if (!periodData) return <div className="p-8">Loading...</div>;

  const allocated = Number(periodData.AllocatedAmount || 0);
  const adjustment = Number(periodData.AdjustmentAmount || 0);
  const totalFund = allocated + adjustment;
  const reserved = Number(periodData.ReservedAmount || 0);
  const payable = Number(periodData.PayableAmount || 0);
  const advanced = Number(periodData.AdvancedAmount || 0);
  const committed = Number(periodData.CommittedAmount || 0);
  const available = totalFund - reserved - payable - advanced - committed;

  const reservedPct = totalFund > 0 ? (reserved / totalFund) * 100 : 0;
  const payablePct = totalFund > 0 ? (payable / totalFund) * 100 : 0;
  const advancedPct = totalFund > 0 ? (advanced / totalFund) * 100 : 0;
  const committedPct = totalFund > 0 ? (committed / totalFund) * 100 : 0;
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
        <Descriptions
          column={2}
          bordered
          size="small"
          items={[
            {
              key: 'budget',
              label: 'Quỹ',
              children: budgets.find((b: any) => b.id === periodData.BudgetID)?.BudgetName || periodData.BudgetID,
            },
            {
              key: 'period',
              label: 'Kỳ',
              children: periods.find((p: any) => p.id === periodData.PeriodID)?.PeriodName || periodData.PeriodID,
            },
            {
              key: 'beginDate',
              label: 'Ngày Bắt đầu',
              children: periodData.BeginDate,
            },
            {
              key: 'endDate',
              label: 'Ngày Kết thúc',
              children: periodData.EndDate,
            },
            {
              key: 'manager',
              label: 'Người quản lý',
              children: employees.find((e: any) => e.id === periodData.BudgetManagerID)?.EmployeeName || periodData.BudgetManagerID,
            },
            {
              key: 'overBudgetPolicy',
              label: 'Chính sách vượt NS',
              children: <Tag color="blue">{periodData.OverBudgetPolicy}</Tag>,
            },
            {
              key: 'allocated',
              label: 'Tiền Cấp phát',
              children: formatCurrency(allocated),
            },
            {
              key: 'adjustment',
              label: 'Điều chỉnh',
              children: formatCurrency(adjustment),
            },
            {
              key: 'reserved',
              label: 'Đang Giữ chỗ',
              children: formatCurrency(reserved),
            },
            {
              key: 'payable',
              label: 'Cần thanh toán',
              children: formatCurrency(payable),
            },
            {
              key: 'advanced',
              label: 'Tạm ứng',
              children: formatCurrency(advanced),
            },
            {
              key: 'committed',
              label: 'Đã Chi',
              children: formatCurrency(committed),
            },
            {
              key: 'available',
              label: 'Khả dụng',
              children: (
                <span className={available < 0 ? 'text-red-600 font-semibold' : 'text-blue-600 font-semibold'}>
                  {formatCurrency(available)}
                </span>
              ),
            },
          ]}
        />

        <div className="mt-8 px-4">
          <h3 className="font-semibold text-lg mb-4">Tiến độ sử dụng ngân sách</h3>
          <div className="flex justify-between mb-2 font-medium">
            <span>Tổng vốn: {formatCurrency(totalFund)}</span>
            <span className={available < 0 ? 'text-red-600' : 'text-blue-600'}>Khả dụng: {formatCurrency(available)}</span>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-5 flex overflow-hidden my-3">
            {committedPct > 0 && <div style={{ width: `${committedPct}%` }} className="bg-green-500 h-full" title={`Đã chi: ${formatCurrency(committed)}`} />}
            {reservedPct > 0 && <div style={{ width: `${reservedPct}%` }} className="bg-yellow-500 h-full" title={`Đang giữ chỗ: ${formatCurrency(reserved)}`} />}
            {payablePct > 0 && <div style={{ width: `${payablePct}%` }} className="bg-orange-500 h-full" title={`Cần thanh toán: ${formatCurrency(payable)}`} />}
            {advancedPct > 0 && <div style={{ width: `${advancedPct}%` }} className="bg-purple-500 h-full" title={`Tạm ứng: ${formatCurrency(advanced)}`} />}
            {availablePct > 0 && <div style={{ width: `${availablePct}%` }} className="bg-gray-300 h-full" title={`Khả dụng: ${formatCurrency(available)}`} />}
          </div>
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <div>
              <span className="inline-block w-3 h-3 bg-green-500 mr-1 rounded-sm"></span> Đã chi ({formatCurrency(committed)})
            </div>
            <div>
              <span className="inline-block w-3 h-3 bg-yellow-500 mr-1 rounded-sm"></span> Đang giữ chỗ ({formatCurrency(reserved)})
            </div>
            <div>
              <span className="inline-block w-3 h-3 bg-orange-500 mr-1 rounded-sm"></span> Cần thanh toán ({formatCurrency(payable)})
            </div>
            <div>
              <span className="inline-block w-3 h-3 bg-purple-500 mr-1 rounded-sm"></span> Tạm ứng ({formatCurrency(advanced)})
            </div>
            <div>
              <span className="inline-block w-3 h-3 bg-gray-200 mr-1 rounded-sm"></span> Khả dụng ({formatCurrency(available)})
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
