'use client';

import React, { useEffect, useState } from 'react';
import { Card, Statistic, Row, Col } from 'antd';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { DollarOutlined, ExclamationCircleOutlined, SafetyOutlined, SwapOutlined } from '@ant-design/icons';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import api from '@/lib/axios';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

export default function BudgetReportsPage() {
  const { systemCurrency } = useSystemFormatter();
  const unitLabel = `(Triệu ${systemCurrency})`;
  const [summary, setSummary] = useState<any>(null);

  // ttnb#390: real aggregates from GET /v1/budgets/reports/summary.
  useEffect(() => {
    api
      .get('/v1/budgets/reports/summary')
      .then((res: any) => setSummary(res.data?.data ?? res.data))
      .catch(() => setSummary(null));
  }, []);

  const toMillions = (v: any) => Math.round((Number(v) || 0) / 1000000);
  const totals = summary?.totals || {};
  const barData = (summary?.byBudget || []).map((b: any) => ({
    name: b.budgetName || b.budgetCode || 'Quỹ',
    allocated: toMillions(b.allocated),
    expended: toMillions(b.committed),
  }));
  const pieData = [
    { name: 'Giữ chỗ', value: toMillions(totals.reserved) },
    { name: 'Công nợ chờ chi', value: toMillions(totals.payable) },
    { name: 'Tạm ứng', value: toMillions(totals.advanced) },
    { name: 'Đã thực chi', value: toMillions(totals.committed) },
  ].filter((d) => d.value > 0);

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Báo cáo Ngân sách (Budget Reports)</h1>
      
      {/* 4 Cards */}
      <Row gutter={16} className="mb-6">
        <Col span={6}>
          <Card variant="borderless" className="bg-blue-50">
            <Statistic title={`Tổng cấp phát ${unitLabel}`} value={toMillions(totals.allocated)} prefix={<DollarOutlined />} styles={{ content: { color: '#1890ff' } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card variant="borderless" className="bg-green-50">
            <Statistic title={`Tổng đã chi ${unitLabel}`} value={toMillions(totals.committed)} prefix={<SafetyOutlined />} styles={{ content: { color: '#52c41a' } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card variant="borderless" className="bg-orange-50">
            <Statistic title={`Tổng đang giữ chỗ ${unitLabel}`} value={toMillions(totals.reserved)} prefix={<SwapOutlined />} styles={{ content: { color: '#faad14' } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card variant="borderless" className="bg-red-50">
            <Statistic title="Cảnh báo vượt ngân sách" value={totals.warningCount || 0} prefix={<ExclamationCircleOutlined />} styles={{ content: { color: '#f5222d' } }} suffix="Phiếu" />
          </Card>
        </Col>
      </Row>

      {/* Charts */}
      <Row gutter={16}>
        <Col span={12}>
          <Card title="Ngân sách vs Thực chi theo Quỹ" variant="borderless">
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={barData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Bar dataKey="allocated" name="Cấp phát" fill="#1890ff" />
                  <Bar dataKey="expended" name="Thực chi" fill="#52c41a" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="Phân bổ chi phí theo Hạng mục" variant="borderless">
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`} outerRadius={100}>
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

    </div>
  );
}
