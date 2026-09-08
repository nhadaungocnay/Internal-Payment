'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Tag from 'antd/es/tag';
import Typography from 'antd/es/typography';
import Select from 'antd/es/select';
import Drawer from 'antd/es/drawer';
import Statistic from 'antd/es/statistic';
import Descriptions from 'antd/es/descriptions';
import message from 'antd/es/message';
import {
  WalletOutlined,
  LockOutlined,
  FileTextOutlined,
  PayCircleOutlined,
  FileDoneOutlined,
} from '@ant-design/icons';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '@/lib/axios';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

const { Title, Text } = Typography;

interface BucketTotals {
  allocated: number;
  adjustment: number;
  reserved: number;
  payable: number;
  advanced: number;
  committed: number;
  available: number;
}

interface OutflowSchedule {
  todayCount: number;
  todayAmount: number;
  next7DaysCount: number;
  next7DaysAmount: number;
  next30DaysCount: number;
  next30DaysAmount: number;
}

interface TrendPoint {
  year: number;
  month: number;
  committedExpense: number;
  budgetBaseline: number;
}

interface DepartmentRow {
  departmentId: string | null;
  departmentName: string | null;
  allocated: number;
  adjustment: number;
  reserved: number;
  payable: number;
  advanced: number;
  committed: number;
  available: number;
  consumedPercent: number;
  availablePercent: number;
  health: string;
}

interface CfoSummary {
  bucketTotals: BucketTotals;
  outflowSchedule: OutflowSchedule;
  monthlyTrend: TrendPoint[];
  departmentMatrix: DepartmentRow[];
}

interface PeriodOption {
  id: string;
  BudgetPeriodName: string;
  Active: boolean;
}

/** Health tag mapping per TASK-224 AC-4 (rule lives backend-side). */
function healthTag(health: string) {
  switch (health) {
    case 'CRITICAL':
      return { color: 'red', label: '🔴 Sắp cạn' };
    case 'WARNING':
      return { color: 'gold', label: '🟡 Chú ý' };
    default:
      return { color: 'green', label: '🟢 Khỏe' };
  }
}

export default function CfoWorkspacePage() {
  const { formatCurrency } = useSystemFormatter();
  const [summary, setSummary] = useState<CfoSummary | null>(null);
  const [periods, setPeriods] = useState<PeriodOption[]>([]);
  const [periodId, setPeriodId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [drawerDept, setDrawerDept] = useState<DepartmentRow | null>(null);

  const fetchSummary = useCallback(async (pid?: string) => {
    setLoading(true);
    try {
      const res = await api.get('/v1/workspace/cfo/summary', {
        params: pid ? { periodId: pid } : {},
      });
      setSummary(res.data?.data || null);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Không thể tải tổng quan dòng tiền');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSummary(periodId);
  }, [fetchSummary, periodId]);

  useEffect(() => {
    let cancelled = false;
    const loadPeriods = async () => {
      try {
        const res = await api.get('/v1/budgets/periods');
        const rows: PeriodOption[] = res.data?.data || [];
        if (!cancelled) setPeriods(rows);
      } catch {
        // Period selector is optional chrome — summary still renders without it.
      }
    };
    void loadPeriods();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Net allocation = Allocated + Adjustment (DECISION-001 denominator). */
  const netAllocation = useMemo(() => {
    if (!summary) return 0;
    return summary.bucketTotals.allocated + summary.bucketTotals.adjustment;
  }, [summary]);

  const pct = (value: number) =>
    netAllocation > 0 ? Math.round((value / netAllocation) * 1000) / 10 : 0;

  const bucketCards = useMemo(() => {
    if (!summary) return [];
    const b = summary.bucketTotals;
    return [
      {
        key: 'available',
        label: 'Khả dụng',
        value: b.available,
        percent: pct(b.available),
        icon: <WalletOutlined className="text-2xl text-emerald-500" />,
        borderClass: 'border-l-emerald-500',
        valueClass: 'text-emerald-600',
      },
      {
        key: 'reserved',
        label: 'Đặt trước',
        value: b.reserved,
        percent: pct(b.reserved),
        icon: <LockOutlined className="text-2xl text-amber-500" />,
        borderClass: 'border-l-amber-500',
        valueClass: 'text-amber-600',
      },
      {
        key: 'payable',
        label: 'Phải thanh toán',
        value: b.payable,
        percent: pct(b.payable),
        icon: <FileTextOutlined className="text-2xl text-blue-500" />,
        borderClass: 'border-l-blue-500',
        valueClass: 'text-blue-600',
      },
      {
        key: 'advanced',
        label: 'Tạm ứng',
        value: b.advanced,
        percent: pct(b.advanced),
          icon: <PayCircleOutlined className="text-2xl text-purple-500" />,
        borderClass: 'border-l-purple-500',
        valueClass: 'text-purple-600',
      },
      {
        key: 'committed',
        label: 'Cam kết',
        value: b.committed,
        percent: pct(b.committed),
          icon: <FileDoneOutlined className="text-2xl text-slate-600" />,
        borderClass: 'border-l-slate-600',
        valueClass: 'text-slate-700',
      },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, netAllocation]);

  const outflowCards = useMemo(() => {
    if (!summary) return [];
    const o = summary.outflowSchedule;
    return [
      {
        key: 'today',
        title: 'Hôm nay',
        subtitle: 'Cần xuất quỹ ngay',
        count: o.todayCount,
        amount: o.todayAmount,
        classes: 'border-red-300 bg-red-50/40',
        valueClass: 'text-red-600',
      },
      {
        key: 'next7',
        title: '7 ngày tới',
        subtitle: 'Lịch chi tuần này',
        count: o.next7DaysCount,
        amount: o.next7DaysAmount,
        classes: 'border-amber-300 bg-amber-50/30',
        valueClass: 'text-amber-600',
      },
      {
        key: 'next30',
        title: '30 ngày tới',
        subtitle: 'Dự báo tháng',
        count: o.next30DaysCount,
        amount: o.next30DaysAmount,
        classes: 'border-blue-300 bg-blue-50/30',
        valueClass: 'text-blue-600',
      },
    ];
  }, [summary]);

  const trendData = useMemo(() => {
    if (!summary) return [];
    return summary.monthlyTrend.map((p) => ({
      name: `T${p.month}/${String(p.year).slice(2)}`,
      'Chi phí thực tế': p.committedExpense,
      'Định mức': p.budgetBaseline,
    }));
  }, [summary]);

  const matrixColumns = [
    {
      title: 'PHÒNG BAN',
      dataIndex: 'departmentName',
      key: 'departmentName',
      render: (val: string | null) => (
        <span className="font-semibold text-gray-800">{val || '—'}</span>
      ),
    },
    {
      title: 'GIỚI HẠN RÒNG',
      key: 'netAlloc',
      align: 'right' as const,
      render: (_: unknown, record: DepartmentRow) => (
        <span className="tabular-nums">
          {formatCurrency(record.allocated + record.adjustment)}
        </span>
      ),
    },
    {
      title: 'ĐÃ SỬ DỤNG',
      key: 'consumed',
      align: 'right' as const,
      render: (_: unknown, record: DepartmentRow) => {
        const consumed =
          record.reserved + record.payable + record.advanced + record.committed;
        return (
          <div>
            <div className="tabular-nums">{formatCurrency(consumed)}</div>
            <Tag className="mt-1">{record.consumedPercent}%</Tag>
          </div>
        );
      },
    },
    {
      title: 'KHẢ DỤNG',
      dataIndex: 'available',
      key: 'available',
      align: 'right' as const,
      render: (val: number, record: DepartmentRow) => (
        <div>
          <div className="tabular-nums font-medium">{formatCurrency(val)}</div>
          <Tag className="mt-1">{record.availablePercent}%</Tag>
        </div>
      ),
    },
    {
      title: 'PHẢI THANH TOÁN',
      dataIndex: 'payable',
      key: 'payable',
      align: 'right' as const,
      render: (val: number) => <span className="tabular-nums">{formatCurrency(val)}</span>,
    },
    {
      title: 'TẠM ỨNG',
      dataIndex: 'advanced',
      key: 'advanced',
      align: 'right' as const,
      render: (val: number) => <span className="tabular-nums">{formatCurrency(val)}</span>,
    },
    {
      title: 'SỨC KHỎE',
      dataIndex: 'health',
      key: 'health',
      render: (val: string) => {
        const t = healthTag(val);
        return <Tag color={t.color}>{t.label}</Tag>;
      },
    },
  ];

  /** System financial evaluation derived from the same rule as the backend tags. */
  const drawerEvaluation = useMemo(() => {
    if (!drawerDept) return '';
    if (drawerDept.health === 'CRITICAL') {
      return `Ngân sách phòng ${drawerDept.departmentName} đang ở mức NGUY HIỂM: khả dụng chỉ còn ${drawerDept.availablePercent}%. Ưu tiên hoãn chi không thiết yếu và xem xét điều chỉnh bổ sung từ quỹ dự phòng.`;
    }
    if (drawerDept.health === 'WARNING') {
      return `Ngân sách phòng ${drawerDept.departmentName} cần theo dõi: đã sử dụng ${drawerDept.consumedPercent}% giới hạn ròng. Rà soát các khoản cam kết sắp đến hạn trước khi phê duyệt thêm.`;
    }
    return `Ngân sách phòng ${drawerDept.departmentName} khỏe mạnh: còn ${drawerDept.availablePercent}% khả dụng, mức sử dụng ${drawerDept.consumedPercent}%. Có thể tiếp nhận đề nghị chi mới trong giới hạn hiện tại.`;
  }, [drawerDept]);

  return (
    <div className="p-6">
      {/* Header + period selector */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Title level={2} style={{ margin: 0 }}>
            Trung tâm Quản trị Dòng tiền &amp; Ngân sách
          </Title>
          <Text type="secondary">
            Góc nhìn điều hành toàn tổ chức — 5 trụ cột ngân sách, lịch xuất quỹ và sức khỏe phòng ban.
          </Text>
        </div>
        <Select
          allowClear
          placeholder="Toàn bộ kỳ ngân sách"
          style={{ minWidth: 240 }}
          value={periodId}
          onChange={(val) => setPeriodId(val)}
          options={periods.map((p) => ({ value: p.id, label: p.BudgetPeriodName }))}
        />
      </div>

      {/* 5-Bucket KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        {bucketCards.map((card) => (
          <Card
            key={card.key}
            className={`shadow-sm border-l-4 ${card.borderClass}`}
            loading={loading && !summary}
          >
            <div className="flex items-start justify-between">
              <div>
                <Text type="secondary">{card.label}</Text>
                <div className={`text-xl font-semibold tabular-nums ${card.valueClass}`}>
                  {formatCurrency(card.value)}
                </div>
                <Tag className="mt-1" color={card.key === 'available' ? 'green' : 'default'}>
                  {card.percent}%
                </Tag>
              </div>
              {card.icon}
            </div>
          </Card>
        ))}
      </div>

      {/* Outflow schedule */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {outflowCards.map((card) => (
          <Card key={card.key} className={`shadow-sm border ${card.classes}`}>
            <Statistic
              title={<span className="font-semibold">{card.title}</span>}
              value={card.count}
              suffix="kế hoạch chi"
              valueStyle={{ color: undefined }}
            />
            <div className={`text-lg font-bold tabular-nums ${card.valueClass}`}>
              {formatCurrency(card.amount)}
            </div>
            <Text type="secondary" className="text-xs">{card.subtitle}</Text>
          </Card>
        ))}
      </div>

      {/* Trend chart + matrix side by side on xl */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 mb-6">
        <Card
          title={<span className="font-bold text-gray-800">Xu hướng chi tiêu 12 tháng</span>}
          className="shadow-sm xl:col-span-5"
        >
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={11} />
              <YAxis
                fontSize={11}
                tickFormatter={(v: number) => `${Math.round(v / 1_000_000)}tr`}
              />
              <Tooltip formatter={(v) => formatCurrency(Number(v))} />
              <Legend />
              <Line
                type="monotone"
                dataKey="Chi phí thực tế"
                stroke="#ef4444"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="Định mức"
                stroke="#10b981"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card
          title={<span className="font-bold text-gray-800">Ma trận sức khỏe ngân sách</span>}
          className="shadow-sm xl:col-span-7"
        >
          <Table
            columns={matrixColumns}
            dataSource={summary?.departmentMatrix || []}
            rowKey={(r: DepartmentRow) => r.departmentId || r.departmentName || '-'}
            loading={loading}
            pagination={false}
            rowClassName={() => 'cursor-pointer'}
            onRow={(record: DepartmentRow) => ({
              onClick: () => setDrawerDept(record),
            })}
            locale={{ emptyText: 'Chưa có phân bổ ngân sách nào' }}
          />
        </Card>
      </div>

      {/* Department drill-down drawer */}
      <Drawer
        open={!!drawerDept}
        onClose={() => setDrawerDept(null)}
        title={
          <span className="font-bold">
            {drawerDept?.departmentName}{' '}
            {drawerDept && <Tag color={healthTag(drawerDept.health).color}>{healthTag(drawerDept.health).label}</Tag>}
          </span>
        }
        size={480}
      >
        {drawerDept && (
          <>
            <Descriptions
              column={1}
              size="small"
              bordered
              className="mb-4"
              items={[
                {
                  key: 'netAlloc',
                  label: 'Giới hạn ròng',
                  children: (
                    <span className="tabular-nums">
                      {formatCurrency(drawerDept.allocated + drawerDept.adjustment)}
                    </span>
                  ),
                },
                {
                  key: 'reserved',
                  label: 'Đặt trước',
                  children: (
                    <span className="tabular-nums">{formatCurrency(drawerDept.reserved)}</span>
                  ),
                },
                {
                  key: 'payable',
                  label: 'Phải thanh toán',
                  children: (
                    <span className="tabular-nums">{formatCurrency(drawerDept.payable)}</span>
                  ),
                },
                {
                  key: 'advanced',
                  label: 'Tạm ứng',
                  children: (
                    <span className="tabular-nums">{formatCurrency(drawerDept.advanced)}</span>
                  ),
                },
                {
                  key: 'committed',
                  label: 'Cam kết',
                  children: (
                    <span className="tabular-nums">{formatCurrency(drawerDept.committed)}</span>
                  ),
                },
                {
                  key: 'available',
                  label: 'Khả dụng',
                  children: (
                    <span className="tabular-nums font-semibold">
                      {formatCurrency(drawerDept.available)}
                    </span>
                  ),
                },
              ]}
            />
            {/* [DEBT]: top-3 expense list needs a per-department expense endpoint.
                Upgrade: extend GET /v1/workspace/cfo/summary with deptTopExpenses. */}
            <Title level={5}>Đánh giá tài chính hệ thống</Title>
            <Text>{drawerEvaluation}</Text>
          </>
        )}
      </Drawer>
    </div>
  );
}
