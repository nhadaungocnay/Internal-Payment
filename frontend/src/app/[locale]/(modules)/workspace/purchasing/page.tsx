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
  ShoppingOutlined,
  SyncOutlined,
  GiftOutlined,
  WalletOutlined,
  FileTextOutlined,
  FileSearchOutlined,
  AuditOutlined,
  AccountBookOutlined,
  CheckCircleOutlined,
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
  waitingHours: number;
  targetUrl: string;
}

interface PurchasingKPIs {
  pendingCount: number;
  pendingAmount: number;
  processingCount: number;
  processingAmount: number;
  deliveryCount: number;
  deliveryAmount: number;
  paymentWaitCount: number;
  paymentWaitAmount: number;
}

interface PaymentKPIs {
  draftCount: number;
  draftAmount: number;
  auditCount: number;
  auditAmount: number;
  approvalCount: number;
  approvalAmount: number;
  accountingCount: number;
  accountingAmount: number;
  completedCount: number;
  completedAmount: number;
}

interface PurchaserSummary {
  purchasingKPIs: PurchasingKPIs;
  paymentKPIs: PaymentKPIs;
  purchaseQueue: QueueRow[];
  paymentQueue: QueueRow[];
}

type Subsystem = 'PURCHASING' | 'PAYMENTS';

/**
 * Card→queue filter mapping by stageCode.
 * Mirrors the LIVE backend sets verbatim (purchaser-workspace.service.ts,
 * TASK-220, verified 2026-08-21) so card counts and table filters always agree.
 */
const PURCHASE_PENDING_CODES = ['AWAITING_PURCHASING'];
const PURCHASE_PROCESSING_CODES = ['IN_PROGRESS', 'AWAITING_PO'];
const PURCHASE_DELIVERY_CODES = ['AWAITING_DELIVERY', 'AWAITING_ACCEPTANCE'];
const PURCHASE_PAYMENT_WAIT_CODES = ['AWAITING_PAYMENT'];

const PAYMENT_DRAFT_CODES = ['START', 'DRAFT', 'BẮT_ĐẦU_(DRAFT)'];
const PAYMENT_AUDIT_CODES = ['AWAITING_BUDGET_REVIEW'];
const PAYMENT_APPROVAL_CODES = ['AWAITING_APPROVAL'];
const PAYMENT_ACCOUNTING_CODES = ['AWAITING_HARDCOPY', 'AWAITING_DISBURSEMENT'];
const PAYMENT_COMPLETED_CODES = ['COMPLETED', 'APPROVED', 'ĐÃ_DUYỆT_HOÀN_THÀNH'];

export default function PurchaserWorkspacePage() {
  const router = useRouter();
  const { formatCurrency } = useSystemFormatter();
  const [summary, setSummary] = useState<PurchaserSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [subsystem, setSubsystem] = useState<Subsystem>('PURCHASING');
  const [purchaseFilter, setPurchaseFilter] = useState<string>('ALL');
  const [paymentFilter, setPaymentFilter] = useState<string>('ALL');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/workspace/purchasing/summary');
      setSummary(res.data?.data || null);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Không thể tải tổng quan mua hàng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSummary();
  }, [fetchSummary]);

  const purchaseCards = useMemo(
    () => [
      {
        key: 'pending',
        label: 'Chờ mua hàng',
        count: summary?.purchasingKPIs?.pendingCount ?? 0,
        sub: formatCurrency(summary?.purchasingKPIs?.pendingAmount ?? 0),
        stageCodes: PURCHASE_PENDING_CODES,
        icon: <ShoppingOutlined className="text-2xl text-amber-500" />,
        valueClass: 'text-amber-600',
        borderClass: 'border-amber-300',
        ringClass: 'ring-2 ring-amber-400',
      },
      {
        key: 'processing',
        label: 'Đang xử lý',
        count: summary?.purchasingKPIs?.processingCount ?? 0,
        sub: formatCurrency(summary?.purchasingKPIs?.processingAmount ?? 0),
        stageCodes: PURCHASE_PROCESSING_CODES,
        icon: <SyncOutlined className="text-2xl text-blue-500" />,
        valueClass: 'text-blue-600',
        borderClass: 'border-blue-300',
        ringClass: 'ring-2 ring-blue-400',
      },
      {
        key: 'delivery',
        label: 'Chờ giao hàng & Nghiệm thu',
        count: summary?.purchasingKPIs?.deliveryCount ?? 0,
        sub: formatCurrency(summary?.purchasingKPIs?.deliveryAmount ?? 0),
        stageCodes: PURCHASE_DELIVERY_CODES,
        icon: <GiftOutlined className="text-2xl text-indigo-500" />,
        valueClass: 'text-indigo-600',
        borderClass: 'border-indigo-300',
        ringClass: 'ring-2 ring-indigo-400',
      },
      {
        key: 'paymentWait',
        label: 'Chờ thanh toán',
        count: summary?.purchasingKPIs?.paymentWaitCount ?? 0,
        sub: formatCurrency(summary?.purchasingKPIs?.paymentWaitAmount ?? 0),
        stageCodes: PURCHASE_PAYMENT_WAIT_CODES,
        icon: <WalletOutlined className="text-2xl text-emerald-500" />,
        valueClass: 'text-emerald-600',
        borderClass: 'border-emerald-300',
        ringClass: 'ring-2 ring-emerald-400',
      },
    ],
    [summary, formatCurrency],
  );

  const paymentCards = useMemo(
    () => [
      {
        key: 'draft',
        label: 'Đề nghị TT chưa gửi',
        count: summary?.paymentKPIs?.draftCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.draftAmount ?? 0),
        stageCodes: PAYMENT_DRAFT_CODES,
        icon: <FileTextOutlined className="text-2xl text-gray-500" />,
        valueClass: 'text-gray-600',
        borderClass: 'border-gray-300',
        ringClass: 'ring-2 ring-gray-400',
      },
      {
        key: 'audit',
        label: 'Chờ kiểm tra hồ sơ',
        count: summary?.paymentKPIs?.auditCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.auditAmount ?? 0),
        stageCodes: PAYMENT_AUDIT_CODES,
        icon: <FileSearchOutlined className="text-2xl text-amber-500" />,
        valueClass: 'text-amber-600',
        borderClass: 'border-amber-300',
        ringClass: 'ring-2 ring-amber-400',
      },
      {
        key: 'approval',
        label: 'Chờ phê duyệt',
        count: summary?.paymentKPIs?.approvalCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.approvalAmount ?? 0),
        stageCodes: PAYMENT_APPROVAL_CODES,
        icon: <AuditOutlined className="text-2xl text-indigo-500" />,
        valueClass: 'text-indigo-600',
        borderClass: 'border-indigo-300',
        ringClass: 'ring-2 ring-indigo-400',
      },
      {
        key: 'accounting',
        label: 'Chờ kế toán xử lý',
        count: summary?.paymentKPIs?.accountingCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.accountingAmount ?? 0),
        stageCodes: PAYMENT_ACCOUNTING_CODES,
        icon: <AccountBookOutlined className="text-2xl text-blue-500" />,
        valueClass: 'text-blue-600',
        borderClass: 'border-blue-300',
        ringClass: 'ring-2 ring-blue-400',
      },
      {
        key: 'completed',
        label: 'Đã thanh toán hoàn tất',
        count: summary?.paymentKPIs?.completedCount ?? 0,
        sub: formatCurrency(summary?.paymentKPIs?.completedAmount ?? 0),
        stageCodes: PAYMENT_COMPLETED_CODES,
        icon: <CheckCircleOutlined className="text-2xl text-emerald-500" />,
        valueClass: 'text-emerald-600',
        borderClass: 'border-emerald-300',
        ringClass: 'ring-2 ring-emerald-400',
      },
    ],
    [summary, formatCurrency],
  );

  const filteredRows = useMemo(() => {
    if (!summary) return [];
    const queue =
      subsystem === 'PURCHASING' ? summary.purchaseQueue || [] : summary.paymentQueue || [];
    const activeKey = subsystem === 'PURCHASING' ? purchaseFilter : paymentFilter;
    if (activeKey === 'ALL') return queue;
    const card =
      subsystem === 'PURCHASING'
        ? purchaseCards.find((c) => c.key === activeKey)
        : paymentCards.find((c) => c.key === activeKey);
    if (!card) return queue;
    return queue.filter((r) => card.stageCodes.includes(r.stageCode || ''));
  }, [summary, subsystem, purchaseFilter, paymentFilter, purchaseCards, paymentCards]);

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
      title: 'NGƯỜI ĐỀ NGHỊ / NHÀ CUNG CẤP',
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
      title: 'TỔNG DỰ TOÁN / SỐ TIỀN CHI',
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
      title: 'THỜI GIAN CHỜ (SLA)',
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

  const activeFilter = subsystem === 'PURCHASING' ? purchaseFilter : paymentFilter;
  const setActiveFilter = (key: string) => {
    if (subsystem === 'PURCHASING') setPurchaseFilter(key);
    else setPaymentFilter(key);
  };
  const cards = subsystem === 'PURCHASING' ? purchaseCards : paymentCards;

  const tabItems = [
    {
      key: 'PURCHASING',
      label: (
        <Badge count={summary?.purchaseQueue?.length ?? 0} size="small" offset={[8, 0]}>
          <span>1. Quản lý Đơn Mua Hàng</span>
        </Badge>
      ),
    },
    {
      key: 'PAYMENTS',
      label: (
        <Badge count={summary?.paymentQueue?.length ?? 0} size="small" offset={[8, 0]}>
          <span>2. Theo Dõi Tiến Độ Thanh Toán</span>
        </Badge>
      ),
    },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <Title level={2} style={{ margin: 0 }}>Không gian Mua hàng</Title>
        <Text type="secondary">
          Quản lý đơn mua hàng và theo dõi tiến độ thanh toán — hai phân hệ song song.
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
      <div
        className={`grid grid-cols-1 gap-4 mb-6 ${
          subsystem === 'PURCHASING' ? 'md:grid-cols-4' : 'md:grid-cols-5'
        }`}
      >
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
            {subsystem === 'PURCHASING' ? 'Hàng chờ Đơn Mua Hàng' : 'Hàng chờ Thanh toán'}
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
