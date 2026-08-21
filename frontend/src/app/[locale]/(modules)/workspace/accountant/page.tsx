'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Tag from 'antd/es/tag';
import Tabs from 'antd/es/tabs';
import Badge from 'antd/es/badge';
import Button from 'antd/es/button';
import Typography from 'antd/es/typography';
import message from 'antd/es/message';
import {
  ClockCircleOutlined,
  ClearOutlined,
  InboxOutlined,
  PayCircleOutlined,
  RollbackOutlined,
  WarningOutlined,
  FileSearchOutlined,
  ImportOutlined,
  AccountBookOutlined,
  BankOutlined,
} from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import { calculateSystemWaitTime } from '@/lib/timezone';

const { Title, Text } = Typography;

interface WorkspaceQueueRow {
  id: string;
  code: string;
  title: string | null;
  requesterName: string | null;
  departmentName: string | null;
  amount: number;
  status: string;
  stageCode: string;
  assigneeChangedAt?: string | null;
  targetUrl: string;
}

interface AdvanceKPIs {
  pendingCount: number;
  pendingAmount: number;
  disburseCount: number;
  disburseAmount: number;
  refundWaitingCount: number;
  refundWaitingAmount: number;
  overdueCount: number;
  overdueAmount: number;
}

interface PaymentKPIs {
  auditCount: number;
  auditAmount: number;
  receiveDocCount: number;
  receiveDocAmount: number;
  accountingCount: number;
  accountingAmount: number;
  disburseCount: number;
  disburseAmount: number;
}

interface SummaryData {
  advanceKPIs: AdvanceKPIs;
  paymentKPIs: PaymentKPIs;
  advanceQueue: WorkspaceQueueRow[];
  paymentQueue: WorkspaceQueueRow[];
}

type SubsystemTab = 'ADVANCE' | 'PAYMENT';
type AdvanceFilter = 'ALL' | 'PENDING' | 'DISBURSE' | 'REFUND_WAITING' | 'OVERDUE';
type PaymentFilter = 'ALL' | 'AUDIT' | 'RECEIVE_DOC' | 'ACCOUNTING' | 'DISBURSE';

/** Live stage codes observed in workspace queues (TASK-216 API). */
const APPROVAL_STAGE_CODES = ['AWAITING_APPROVAL', 'CHỜ_TRƯỞNG_PHÒNG_DUYỆT', 'CHỜ_CFO_DUYỆT'];
const APPROVED_STAGE_CODES = ['APPROVED', 'ĐÃ_DUYỆT_HOÀN_THÀNH'];

// [DEBT]: backend queue rows are not tagged with REFUND_WAITING/OVERDUE (advance) or
// RECEIVE_DOC/ACCOUNTING/DISBURSE (payment) buckets yet. Those cards filter best-effort
// to the outstanding approved set until the API tags queue rows. Upgrade: backend adds bucket field.
const ADVANCE_FILTER_STAGES: Record<Exclude<AdvanceFilter, 'ALL'>, string[]> = {
  PENDING: APPROVAL_STAGE_CODES,
  DISBURSE: APPROVED_STAGE_CODES,
  REFUND_WAITING: APPROVED_STAGE_CODES,
  OVERDUE: APPROVED_STAGE_CODES,
};

const PAYMENT_FILTER_STAGES: Record<Exclude<PaymentFilter, 'ALL'>, string[]> = {
  AUDIT: APPROVAL_STAGE_CODES,
  RECEIVE_DOC: APPROVED_STAGE_CODES,
  ACCOUNTING: APPROVED_STAGE_CODES,
  DISBURSE: APPROVED_STAGE_CODES,
};

function matchesStageCodes(stageCode: string | undefined, codes: string[]): boolean {
  const normalized = (stageCode || '').toUpperCase();
  return codes.some((c) => c.toUpperCase() === normalized);
}

function stageTagColor(stageCode?: string): string {
  if (matchesStageCodes(stageCode, APPROVAL_STAGE_CODES)) return 'processing';
  if (matchesStageCodes(stageCode, APPROVED_STAGE_CODES)) return 'success';
  return 'default';
}

export default function AccountantWorkspacePage() {
  const router = useRouter();
  const { formatCurrency } = useSystemFormatter();
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<SubsystemTab>('ADVANCE');
  const [advanceFilter, setAdvanceFilter] = useState<AdvanceFilter>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('ALL');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/workspace/accountant/summary');
      setSummary(res.data?.data || null);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Không thể tải tổng quan không gian kế toán');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSummary();
  }, [fetchSummary]);

  /** In-place filter pipeline (DECISION-034 style): base queue → active card → sort. */
  const tableRows = useMemo(() => {
    if (!summary) return [];
    const base = activeTab === 'ADVANCE' ? summary.advanceQueue : summary.paymentQueue;
    let rows = base || [];
    if (activeTab === 'ADVANCE' && advanceFilter !== 'ALL') {
      const stages = ADVANCE_FILTER_STAGES[advanceFilter];
      rows = rows.filter((row) => matchesStageCodes(row.stageCode, stages));
    }
    if (activeTab === 'PAYMENT' && paymentFilter !== 'ALL') {
      const stages = PAYMENT_FILTER_STAGES[paymentFilter];
      rows = rows.filter((row) => matchesStageCodes(row.stageCode, stages));
    }
    const changedAt = (row: WorkspaceQueueRow) =>
      row.assigneeChangedAt ? new Date(row.assigneeChangedAt).getTime() : 0;
    return [...rows].sort((a, b) => changedAt(b) - changedAt(a));
  }, [summary, activeTab, advanceFilter, paymentFilter]);

  const advanceCards = useMemo(() => {
    const kpi = summary?.advanceKPIs;
    return [
      {
        key: 'PENDING' as AdvanceFilter,
        label: 'Chờ xử lý',
        count: kpi?.pendingCount ?? 0,
        sub: formatCurrency(Number(kpi?.pendingAmount ?? 0)),
        icon: <InboxOutlined className="text-2xl text-blue-500" />,
        valueClass: 'text-blue-600',
        borderClass: 'border-blue-300',
        ringClass: 'ring-2 ring-blue-400',
      },
      {
        key: 'DISBURSE' as AdvanceFilter,
        label: 'Chờ chi tiền tạm ứng',
        count: kpi?.disburseCount ?? 0,
        sub: formatCurrency(Number(kpi?.disburseAmount ?? 0)),
        icon: <PayCircleOutlined className="text-2xl text-emerald-500" />,
        valueClass: 'text-emerald-600',
        borderClass: 'border-emerald-300',
        ringClass: 'ring-2 ring-emerald-400',
      },
      {
        key: 'REFUND_WAITING' as AdvanceFilter,
        label: 'Chờ hoàn ứng',
        count: kpi?.refundWaitingCount ?? 0,
        sub: formatCurrency(Number(kpi?.refundWaitingAmount ?? 0)),
        icon: <RollbackOutlined className="text-2xl text-violet-500" />,
        valueClass: 'text-violet-600',
        borderClass: 'border-violet-300',
        ringClass: 'ring-2 ring-violet-400',
      },
      {
        key: 'OVERDUE' as AdvanceFilter,
        label: 'Quá hạn',
        count: kpi?.overdueCount ?? 0,
        sub: formatCurrency(Number(kpi?.overdueAmount ?? 0)),
        icon: <WarningOutlined className="text-2xl text-red-500" />,
        valueClass: 'text-red-600',
        borderClass: 'border-red-300',
        ringClass: 'ring-2 ring-red-400',
      },
    ];
  }, [summary, formatCurrency]);

  const paymentCards = useMemo(() => {
    const kpi = summary?.paymentKPIs;
    return [
      {
        key: 'AUDIT' as PaymentFilter,
        label: 'Chờ kiểm tra hồ sơ',
        count: kpi?.auditCount ?? 0,
        sub: formatCurrency(Number(kpi?.auditAmount ?? 0)),
        icon: <FileSearchOutlined className="text-2xl text-amber-500" />,
        valueClass: 'text-amber-600',
        borderClass: 'border-amber-300',
        ringClass: 'ring-2 ring-amber-400',
      },
      {
        // Zero-backed KPI ([DEBT] TASK-216): rendered normally with count 0 until backend backs it.
        key: 'RECEIVE_DOC' as PaymentFilter,
        label: 'Chờ nhận hồ sơ',
        count: kpi?.receiveDocCount ?? 0,
        sub: formatCurrency(Number(kpi?.receiveDocAmount ?? 0)),
        icon: <ImportOutlined className="text-2xl text-indigo-500" />,
        valueClass: 'text-indigo-600',
        borderClass: 'border-indigo-300',
        ringClass: 'ring-2 ring-indigo-400',
      },
      {
        key: 'ACCOUNTING' as PaymentFilter,
        label: 'Chờ hạch toán',
        count: kpi?.accountingCount ?? 0,
        sub: formatCurrency(Number(kpi?.accountingAmount ?? 0)),
        icon: <AccountBookOutlined className="text-2xl text-cyan-500" />,
        valueClass: 'text-cyan-600',
        borderClass: 'border-cyan-300',
        ringClass: 'ring-2 ring-cyan-400',
      },
      {
        key: 'DISBURSE' as PaymentFilter,
        label: 'Chờ thanh toán',
        count: kpi?.disburseCount ?? 0,
        sub: formatCurrency(Number(kpi?.disburseAmount ?? 0)),
        icon: <BankOutlined className="text-2xl text-green-500" />,
        valueClass: 'text-green-600',
        borderClass: 'border-green-300',
        ringClass: 'ring-2 ring-green-400',
      },
    ];
  }, [summary, formatCurrency]);

  const activeCards = activeTab === 'ADVANCE' ? advanceCards : paymentCards;
  const activeFilter = activeTab === 'ADVANCE' ? advanceFilter : paymentFilter;

  const handleCardClick = (key: AdvanceFilter | PaymentFilter) => {
    // Toggleable: clicking the active card resets back to ALL (DECISION-034 style).
    if (activeTab === 'ADVANCE') {
      setAdvanceFilter((prev) => (prev === key ? 'ALL' : (key as AdvanceFilter)));
    } else {
      setPaymentFilter((prev) => (prev === key ? 'ALL' : (key as PaymentFilter)));
    }
  };

  const columns = useMemo(
    () => [
      {
        title: 'TIÊU ĐỀ',
        dataIndex: 'title',
        key: 'title',
        render: (val: string | null, record: WorkspaceQueueRow) => (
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
        render: (val: string | null, record: WorkspaceQueueRow) => (
          <div>
            <div className="text-gray-800">{val || '—'}</div>
            <div className="text-xs text-gray-500">{record.departmentName || ''}</div>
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
        render: (val: string, record: WorkspaceQueueRow) => (
          <Tag color={stageTagColor(record.stageCode)}>{val || '—'}</Tag>
        ),
      },
      {
        title: activeTab === 'ADVANCE' ? 'HẠN HOÀN ỨNG / THỜI GIAN CHỜ' : 'THỜI GIAN CHỜ',
        dataIndex: 'assigneeChangedAt',
        key: 'waitTime',
        render: (_: unknown, record: WorkspaceQueueRow) => (
          <div className="flex items-center gap-1 text-orange-500 font-medium">
            <ClockCircleOutlined />
            <span>{calculateSystemWaitTime(record.assigneeChangedAt || undefined, false)}</span>
          </div>
        ),
      },
    ],
    [activeTab, formatCurrency],
  );

  const clearButton =
    advanceFilter !== 'ALL' || paymentFilter !== 'ALL' ? (
      <Button
        icon={<ClearOutlined />}
        onClick={() => {
          setAdvanceFilter('ALL');
          setPaymentFilter('ALL');
        }}
      >
        Xóa bộ lọc
      </Button>
    ) : null;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <Title level={2} style={{ margin: 0 }}>Không gian làm việc Kế toán</Title>
        <Text type="secondary">
          Quản lý hồ sơ tạm ứng và thanh toán theo hai phân hệ độc lập.
        </Text>
      </div>

      {/* Dual-subsystem switcher (DECISION-037) */}
      <Tabs
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key as SubsystemTab)}
        items={[
          {
            key: 'ADVANCE',
            label: (
              <Badge count={summary?.advanceQueue.length ?? 0} size="small" offset={[8, -2]}>
                <span>1. Quản lý Tạm ứng</span>
              </Badge>
            ),
          },
          {
            key: 'PAYMENT',
            label: (
              <Badge count={summary?.paymentQueue.length ?? 0} size="small" offset={[8, -2]}>
                <span>2. Quản lý Thanh toán</span>
              </Badge>
            ),
          },
        ]}
        className="mb-4"
      />

      {/* Row of 4 status cards filtering the queue in-place (DECISION-033/034) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {activeCards.map((card) => {
          const isActive = activeFilter === card.key;
          return (
            <Card
              key={card.key}
              className={`shadow-sm cursor-pointer transition-shadow ${card.borderClass} ${
                isActive ? `${card.ringClass} shadow-md` : 'hover:shadow-md'
              }`}
              onClick={() => handleCardClick(card.key)}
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

      {/* Full-width interactive queue table — pure row-click drill-down (DECISION-036) */}
      <Card
        title={
          <span className="font-bold text-gray-800">
            {activeTab === 'ADVANCE' ? 'Hàng chờ Tạm ứng' : 'Hàng chờ Thanh toán'}
            {activeFilter !== 'ALL' && (
              <Tag color="processing" className="ml-2">
                {activeCards.find((c) => c.key === activeFilter)?.label}
              </Tag>
            )}
          </span>
        }
        extra={clearButton}
        className="shadow-sm border-gray-200"
      >
        <Table
          columns={columns}
          dataSource={tableRows}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
          locale={{ emptyText: 'Không có phiếu nào khớp bộ lọc' }}
          rowClassName={() => 'cursor-pointer'}
          onRow={(record: WorkspaceQueueRow) => ({
            onClick: () => router.push(record.targetUrl),
          })}
        />
      </Card>
    </div>
  );
}
