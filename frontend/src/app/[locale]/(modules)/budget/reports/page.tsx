'use client';

import React from 'react';
import { Card, Statistic, Row, Col } from 'antd';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line } from 'recharts';
import { DollarOutlined, ExclamationCircleOutlined, SafetyOutlined, SwapOutlined } from '@ant-design/icons';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

const barData = [
  { name: 'Q.Marketing', allocated: 500, expended: 200 },
  { name: 'Q.IT', allocated: 300, expended: 280 },
  { name: 'Q.Hành chính', allocated: 200, expended: 50 },
  { name: 'Q.Khuyến mãi', allocated: 800, expended: 400 },
];

const pieData = [
  { name: 'Di chuyển', value: 400 },
  { name: 'Mua sắm', value: 300 },
  { name: 'Sự kiện', value: 300 },
  { name: 'Khác', value: 200 },
];
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const lineData = [
  { name: 'T1', chi: 40 },
  { name: 'T2', chi: 30 },
  { name: 'T3', chi: 20 },
  { name: 'T4', chi: 27 },
  { name: 'T5', chi: 18 },
  { name: 'T6', chi: 23 },
  { name: 'T7', chi: 34 },
];

export default function BudgetReportsPage() {
  const { systemCurrency } = useSystemFormatter();
  const unitLabel = `(Triệu ${systemCurrency})`;

  return (
    <div>
      <h1 className="text-2xl font-semibold mb-6">Báo cáo Ngân sách (Budget Reports)</h1>
      
      {/* 4 Cards */}
      <Row gutter={16} className="mb-6">
        <Col span={6}>
          <Card variant="borderless" className="bg-blue-50">
            <Statistic title={`Tổng cấp phát ${unitLabel}`} value={1800} prefix={<DollarOutlined />} styles={{ content: { color: '#1890ff' } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card variant="borderless" className="bg-green-50">
            <Statistic title={`Tổng đã chi ${unitLabel}`} value={930} prefix={<SafetyOutlined />} styles={{ content: { color: '#52c41a' } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card variant="borderless" className="bg-orange-50">
            <Statistic title={`Tổng đang giữ chỗ ${unitLabel}`} value={120} prefix={<SwapOutlined />} styles={{ content: { color: '#faad14' } }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card variant="borderless" className="bg-red-50">
            <Statistic title="Cảnh báo vượt ngân sách" value={3} prefix={<ExclamationCircleOutlined />} styles={{ content: { color: '#f5222d' } }} suffix="Phiếu" />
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

      <Row gutter={16} className="mt-6">
        <Col span={24}>
          <Card title={`Xu hướng chi tiêu theo Tháng ${unitLabel}`} variant="borderless">
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={lineData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <RechartsTooltip />
                  <Legend />
                  <Line type="monotone" dataKey="chi" name="Thực chi" stroke="#8884d8" activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

    </div>
  );
}
