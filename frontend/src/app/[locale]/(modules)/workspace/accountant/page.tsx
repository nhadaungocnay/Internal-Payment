'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Tag from 'antd/es/tag';
import Typography from 'antd/es/typography';
import Tabs from 'antd/es/tabs';
import Badge from 'antd/es/badge';
import Button from 'antd/es/button';
import { message } from '@/lib/feedback';
import {
  ClockCircleOutlined,
  AuditOutlined,
  WalletOutlined,
  FileDoneOutlined,
  WarningOutlined,
  ClearOutlined,
} from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import { calculateSystemWaitTime } from '@/lib/timezone';

const { Title, Text } = Typography;

interface QueueRow {
  id: string;
  code: string;
  title: string | null;
  requesterName: string | null;
  departmentName: string | null;
  amount: number;
  status: string | null;
  stageCode: string | null;
  assigneeChangedAt: string | null;
  targetUrl: string;
}

interface AccountantSummary {
  advanceKPIs: Record<string, number>;
  paymentKPIs: Record<string, number>;
  advanceQueue: QueueRow[];
  paymentQueue: QueueRow[];
}

type Subsystem = 'ADVANCE' | 'PAYMENT';

/** Live stage codes (WorkflowStatus catalog, verified 2026-08-21). */
const PENDING_STAGE_CODES = [
  'AWAITING_APPROVAL',
  'WAIT_DEPT_APPROVE',
  'CHỜ_TRƯỞNG_PHÒNG_DUYỆT',
  'CHỜ_CFO_DUYỆT',
];
const APPROVED_STAGE_CODES = ['APPROVED', 'ĐÃ_DUYỆT_HOÀN_THÀNH'];
const AUDIT_STAGE_CODES = [
  'AWAITING_APPROVAL',
  'WAIT_DEPT_APPROVE',
  'CHỜ_TRƯỞNG_PHÒNG_DUYỆT',
];
const ACCOUNTING_STAGE_CODES = ['CHỜ_CFO_DUYỆT'];

export default function AccountantWorkspacePage() {
  const router = useRouter();
  const { formatCurrency } = useSystemFormatter();
  const [summary, setSummary] = useState<AccountantSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [subsystem, setSubsystem] = useState<Subsystem>('ADVANCE');
  const [advanceFilter, setAdvanceFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/workspace/accountant/summary');
      setSummary(res.data?.data || null);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Không thể tải tổng quan kế toán');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSummary();
  }, [fetchSummary]);

  /**
   * Card→queue filter mapping by stageCode.
   * Limitation ([DEBT]): queue rows carry no ExpectedClearingDate/Remaining
   * fields, so refundWaiting/overdue cards best-effort show the outstanding
   * (approved) rows; precise aging lives in the KPI counts.
   */
  const filteredRows = useMemo(() => {
    if (!summary) return [];
    if (subsystem === 'ADVANCE') {
      const queue = summary.advanceQueue || [];
      switch (advanceFilter) {
        case 'pending':
          return queue.filter((r) => PENDING_STAGE_CODES.includes(r.stageCode || ''));
        case 'disburse':
        case 'refundWaiting':
        case 'overdue':
          return queue.filter((r) => APPROVED_STAGE_CODES.includes(r.stageCode || ''));
        default:
          return queue;
      }
    }
    const queue = summary.paymentQueue || [];
    switch (paymentFilter) {
      case 'audit':
        return queue.filter((r) => AUDIT_STAGE_CODES.includes(r.stageCode || ''));
      case 'receiveDoc':
        return []; // no backing stage code yet ([DEBT] on backend)
      case 'accounting':
        return queue.filter((r) => ACCOUNTING_STAGE_CODES.includes(r.stageCode || ''));
      case 'disburse':
        return queue.filter((r) => APPROVED_STAGE_CODES.includes(r.stageCode || ''));
      default:
        return queue;
    }
  }, [summary, subsystem, advanceFilter, paymentFilter]);

  const advanceCards = useMemo(
    () => [
      {
        key: 'pending',
        label: 'Chờ xử lý',
        count: summary?.advanceKPIs?.pendingCount ?? 0,
        sub: formatCurrency(summary?.advanceKPIs?.pendingAmount ?? 0),
        icon: <AuditOutlined className="text-2xl text-blue-500" />,
        valueClass: 'text-blue-600',
        borderClass: 'border-blue-300',
        ringClass: 'ring-2 ring-blue-400',
      },
      {
        key: 'disburse',
        label: 'Chờ chi tiền tạm ứng',
        count: summary?.advanceKPIs?.disburseCount ?? 0,
        sub: formatCurrency(summary?.advanceKPIs?.disburseAmount ?? 0),
        icon: <WalletOutlined className="text-2xl text-amber-500" />,
        valueClass: 'text-amber-600',
        borderClass: 'border-amber-300',
        ringClass: 'ring-2 ring-amber-400',
      },
      {
        key: 'refundWaiting',
        label: 'Chờ hoàn ứng',
        count: summary?.advanceKPIs?.refundWaitingCount ?? 0,
        sub: formatCurrency(summary?.advanceKPIs?.refundWaitingAmount ?? 0),
        icon: <FileDoneOutlined className="text-2xl text-green-500" />,
        valueClass: 'text-green-600',
        borderClass: 'border-green-300',
        ringClass: 'ring-2 ring-green-400',
      },
      {
        key: 'overdue',
        label: 'Quá hạn',
        count: summary?.advanceKPIs?.overdueCount ?? 0,
        sub: formatCurrency(summary?.advanceKPIs?.overdueAmount ?? 0),
        icon: <WarningOutlined className="text-2xl text-red-500" />,
        valueClass: 'text-red-600',
        borderClass: 'border-red-300',
        ringClass: 'ring-2 ring-red-400',
      },
    ],
    [summary, formatCurrency],
  );

  const paymentCards = useMemo(
    () => [
      {
        key: 'audit',
        label: 'Chờ kiểm tra hồ sơ',
        count: summary?.paymentKPIs?.auditCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.auditAmount ?? 0),
        icon: <AuditOutlined className="text-2xl text-blue-500" />,
        valueClass: 'text-blue-600',
        borderClass: 'border-blue-300',
        ringClass: 'ring-2 ring-blue-400',
      },
      {
        key: 'receiveDoc',
        label: 'Chờ nhận hồ sơ',
        count: summary?.paymentKPIs?.receiveDocCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.receiveDocAmount ?? 0),
        icon: <FileDoneOutlined className="text-2xl text-purple-500" />,
        valueClass: 'text-purple-600',
        borderClass: 'border-purple-300',
        ringClass: 'ring-2 ring-purple-400',
      },
      {
        key: 'accounting',
        label: 'Chờ hạch toán',
        count: summary?.paymentKPIs?.accountingCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.accountingAmount ?? 0),
        icon: <WalletOutlined className="text-2xl text-amber-500" />,
        valueClass: 'text-amber-600',
        borderClass: 'border-amber-300',
        ringClass: 'ring-2 ring-amber-400',
      },
      {
        key: 'disburse',
        label: 'Chờ thanh toán',
        count: summary?.paymentKPIs?.disburseCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.disburseAmount ?? 0),
        icon: <WarningOutlined className="text-2xl text-red-500" />,
        valueClass: 'text-red-600',
        borderClass: 'border-red-300',
        ringClass: 'ring-2 ring-red-400',
      },
    ],
    [summary, formatCurrency],
  );

  const columns = [
    {
      title: 'TIÊU ĐỀ',
      dataIndex: 'title',
      key: 'title',
      render: (val: string | null, record: QueueRow) => (
        <div>
          <div className="font-semibold text-gray-800">{val || '(Không có tiêu đề)'}</div>
          <Tag color="blue" className="mt-1">{record.code}</Tag>
        </div>
      ),
    },
    {
      title: 'NGƯỜI ĐỀ NGHỊ',
      dataIndex: 'requesterName',
      key: 'requesterName',
      render: (val: string | null, record: QueueRow) => (
        <div>
          <div>{val || '—'}</div>
          {record.departmentName ? (
            <Text type="secondary" className="text-xs">{record.departmentName}</Text>
          ) : null}
        </div>
      ),
    },
    {
      title: 'SỐ TIỀN',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (val: number) => (
        <span className="tabular-nums font-medium">{formatCurrency(Number(val || 0))}</span>
      ),
    },
    {
      title: 'TRẠNG THÁI NGHIỆP VỤ',
      dataIndex: 'status',
      key: 'status',
      render: (val: string | null) => <Tag>{val || '—'}</Tag>,
    },
    {
      title: 'HẠN HOÀN ỨNG / THỜI GIAN CHỜ',
      dataIndex: 'assigneeChangedAt',
      key: 'waitTime',
      render: (val: string | null) => (
        <div className="flex items-center gap-1 text-orange-500 font-medium">
          <ClockCircleOutlined />
          <span>{calculateSystemWaitTime(val || undefined, false)}</span>
        </div>
      ),
    },
  ];

  const activeFilter = subsystem === 'ADVANCE' ? advanceFilter : paymentFilter;
  const setActiveFilter = (key: string) => {
    if (subsystem === 'ADVANCE') setAdvanceFilter(key);
    else setPaymentFilter(key);
  };
  const cards = subsystem === 'ADVANCE' ? advanceCards : paymentCards;

  const tabItems = [
    {
      key: 'ADVANCE',
      label: (
        <Badge count={summary?.advanceQueue?.length ?? 0} size="small" offset={[8, 0]}>
          <span>1. Quản lý Tạm ứng</span>
        </Badge>
      ),
    },
    {
      key: 'PAYMENT',
      label: (
        <Badge count={summary?.paymentQueue?.length ?? 0} size="small" offset={[8, 0]}>
          <span>2. Quản lý Thanh toán</span>
        </Badge>
      ),
    },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <Title level={2} style={{ margin: 0 }}>Không gian Kế toán</Title>
        <Text type="secondary">
          Quản lý tạm ứng và thanh toán toàn tổ chức — hai phân hệ song song.
        </Text>
      </div>

      {/* Dual-subsystem switcher */}
      <Tabs
        activeKey={subsystem}
        onChange={(key) => setSubsystem(key as Subsystem)}
        items={tabItems}
        className="mb-4"
      />

      {/* Status cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {cards.map((card) => {
          const isActive = activeFilter === card.key;
          return (
            <Card
              key={card.key}
              className={`shadow-sm cursor-pointer transition-shadow ${card.borderClass} ${
                isActive ? `${card.ringClass} shadow-md` : 'hover:shadow-md'
              }`}
              onClick={() => setActiveFilter(isActive ? 'ALL' : card.key)}
            >
              <div className="flex items-start justify-between">
                <div>
                  <Text type="secondary">{card.label}</Text>
                  <div className={`text-2xl font-semibold tabular-nums ${card.valueClass}`}>
                    {card.count}
                  </div>
                  <Text className={`tabular-nums ${isActive ? 'text-gray-700' : 'text-gray-500'}`}>
                    {card.sub}
                  </Text>
                </div>
                {card.icon}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Queue table */}
      <Card
        title={
          <span className="font-bold text-gray-800">
            {subsystem === 'ADVANCE' ? 'Hàng chờ Tạm ứng' : 'Hàng chờ Thanh toán'}
            {activeFilter !== 'ALL' && (
              <Tag color="processing" className="ml-2">
                {cards.find((c) => c.key === activeFilter)?.label}
              </Tag>
            )}
          </span>
        }
        extra={
          activeFilter !== 'ALL' ? (
            <Button icon={<ClearOutlined />} onClick={() => setActiveFilter('ALL')}>
              Xóa bộ lọc
            </Button>
          ) : null
        }
        className="shadow-sm border-gray-200"
      >
        <Table
          columns={columns}
          dataSource={filteredRows}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
          locale={{ emptyText: 'Không có giao dịch nào trong hàng chờ' }}
          rowClassName={() => 'cursor-pointer'}
          onRow={(record: QueueRow) => ({
            onClick: () => router.push(record.targetUrl || `/transaction/${record.code || record.id}`),
          })}
        />
      </Card>
    </div>
  );
}
