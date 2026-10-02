'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Tag from 'antd/es/tag';
import Button from 'antd/es/button';
import Dropdown from 'antd/es/dropdown';
import Typography from 'antd/es/typography';
import Input from 'antd/es/input';
import Tabs from 'antd/es/tabs';
import { message } from '@/lib/feedback';
import {
  PlusOutlined,
  WarningOutlined,
  ExclamationCircleOutlined,
  FileTextOutlined,
  ClockCircleOutlined,
  UserOutlined,
  SearchOutlined,
  WalletOutlined,
  ClearOutlined,
} from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import { calculateSystemWaitTime } from '@/lib/timezone';

const { Title, Text } = Typography;

interface WorkspaceTransactionRow {
  id: string;
  title: string | null;
  code: string;
  typeCode: string;
  type: string;
  amount: number;
  statusCode: string;
  status: string;
  nextApprover: string | null;
  updatedAt: string | null;
  assigneeChangedAt?: string | null;
  waitingHours: number;
  isFinal: boolean;
  targetUrl: string;
  remainingAmount?: number;
  expectedClearingDate?: string | null;
}

interface SummaryData {
  advanceBalance?: {
    totalOutstandingAmount: number;
    overdueAmount: number;
    overdueCount: number;
    inPeriodAmount: number;
    inPeriodCount: number;
  };
  widgets: {
    overdueAdvances: { count: number; totalAmount: number };
    rejected: { count: number };
    drafts: { count: number };
  };
  pendingTransactions: WorkspaceTransactionRow[];
  focusLists?: {
    OVERDUE: WorkspaceTransactionRow[];
    ADVANCE: WorkspaceTransactionRow[];
    REJECTED: WorkspaceTransactionRow[];
    DRAFTS: WorkspaceTransactionRow[];
  };
}

type FocusFilter = 'ALL' | 'OVERDUE' | 'ADVANCE' | 'REJECTED' | 'DRAFTS';
type TypeFilter = 'ALL' | 'REQUEST' | 'ADVANCE' | 'PAYMENT' | 'REFUND';

const CREATE_MENU_ITEMS = [
  { key: 'request', label: 'Tạo Tờ trình', icon: <FileTextOutlined />, path: '/request/create' },
  { key: 'advance', label: 'Tạo Tạm ứng', icon: <FileTextOutlined />, path: '/advance/create' },
  { key: 'payment', label: 'Tạo Thanh toán', icon: <FileTextOutlined />, path: '/payment/create' },
];

const TYPE_TAB_ITEMS = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'REQUEST', label: 'Tờ trình' },
  { key: 'ADVANCE', label: 'Tạm ứng' },
  { key: 'PAYMENT', label: 'Thanh toán' },
  { key: 'REFUND', label: 'Hoàn ứng' },
];

function statusTagColor(statusCode?: string): string {
  if (!statusCode) return 'default';
  if (statusCode.toUpperCase().includes('REJECT') || statusCode.includes('TỪ_CHỐI')) return 'error';
  if (statusCode.includes('CHỜ') || statusCode.includes('WAIT') || statusCode.includes('AWAIT')) return 'processing';
  return 'default';
}

/** Type-tab matching on TransactionTypeCode prefixes (live codes: REQ_*, ADV_*, ADVANCE_REFUND, PAY*). */
function matchesTypeFilter(typeCode: string, filter: TypeFilter): boolean {
  const code = (typeCode || '').toUpperCase();
  switch (filter) {
    case 'REQUEST':
      return code.startsWith('REQ');
    case 'ADVANCE':
      return code.startsWith('ADV_');
    case 'PAYMENT':
      return code.startsWith('PAY');
    case 'REFUND':
      return code.startsWith('ADVANCE_REFUND');
    default:
      return true;
  }
}

export default function RequesterWorkspacePage() {
  const router = useRouter();
  const { formatCurrency } = useSystemFormatter();
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeFocusFilter, setActiveFocusFilter] = useState<FocusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [searchText, setSearchText] = useState('');

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/workspace/requester/summary');
      setSummary(res.data?.data || null);
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Không thể tải tổng quan không gian làm việc');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchSummary();
  }, [fetchSummary]);

  /**
   * In-place filter pipeline (DECISION-034): base pool → type tab → focus card → search.
   * Base pool merges every categorized list (deduped by id) so "Tất cả" shows everything.
   */
  const tableRows = useMemo(() => {
    if (!summary) return [];
    const lists = summary.focusLists;
    const merged = [
      ...(summary.pendingTransactions || []),
      ...(lists?.REJECTED || []),
      ...(lists?.DRAFTS || []),
      ...(lists?.OVERDUE || []),
      ...(lists?.ADVANCE || []),
    ];
    const seen = new Set<string>();
    const base = merged.filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });

    let rows = base;
    if (typeFilter !== 'ALL') {
      rows = rows.filter((row) => matchesTypeFilter(row.typeCode, typeFilter));
    }
    if (activeFocusFilter !== 'ALL' && lists) {
      rows = rows.filter((row) => (lists[activeFocusFilter] || []).some((f) => f.id === row.id));
    }
    const keyword = searchText.trim().toLowerCase();
    if (keyword) {
      rows = rows.filter(
        (row) =>
          (row.title || '').toLowerCase().includes(keyword) ||
          (row.code || '').toLowerCase().includes(keyword),
      );
    }
    return rows.sort((a, b) => {
      const ta = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const tb = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return tb - ta;
    });
  }, [summary, typeFilter, activeFocusFilter, searchText]);

  const focusCards = useMemo(() => {
    const balance = summary?.advanceBalance;
    const lists = summary?.focusLists;
    return [
      {
        key: 'OVERDUE' as FocusFilter,
        label: 'Tạm ứng quá hạn',
        count: lists?.OVERDUE.length ?? summary?.widgets.overdueAdvances.count ?? 0,
        sub: formatCurrency(balance?.overdueAmount ?? summary?.widgets.overdueAdvances.totalAmount ?? 0),
        icon: <WarningOutlined className="text-2xl text-red-500" />,
        valueClass: 'text-red-600',
        borderClass: 'border-red-300',
        ringClass: 'ring-2 ring-red-400',
      },
      {
        key: 'ADVANCE' as FocusFilter,
        label: 'Đang giữ tạm ứng',
        count: lists?.ADVANCE.length ?? 0,
        sub: formatCurrency(balance?.inPeriodAmount ?? 0),
        icon: <WalletOutlined className="text-2xl text-amber-500" />,
        valueClass: 'text-amber-600',
        borderClass: 'border-amber-300',
        ringClass: 'ring-2 ring-amber-400',
      },
      {
        key: 'REJECTED' as FocusFilter,
        label: 'Cần giải trình lại',
        count: lists?.REJECTED.length ?? summary?.widgets.rejected.count ?? 0,
        sub: 'phiếu bị từ chối',
        icon: <ExclamationCircleOutlined className="text-2xl text-orange-500" />,
        valueClass: 'text-orange-500',
        borderClass: 'border-orange-300',
        ringClass: 'ring-2 ring-orange-400',
      },
      {
        key: 'DRAFTS' as FocusFilter,
        label: 'Đang soạn dở',
        count: lists?.DRAFTS.length ?? summary?.widgets.drafts.count ?? 0,
        sub: 'phiếu nháp chưa gửi',
        icon: <FileTextOutlined className="text-2xl text-blue-500" />,
        valueClass: 'text-blue-600',
        borderClass: 'border-blue-300',
        ringClass: 'ring-2 ring-blue-400',
      },
    ];
  }, [summary, formatCurrency]);

  const handleFocusCardClick = (key: FocusFilter) => {
    // Toggleable: clicking the active card resets back to ALL (DECISION-034).
    setActiveFocusFilter((prev) => (prev === key ? 'ALL' : key));
  };

  const columns = [
    {
      title: 'TIÊU ĐỀ',
      dataIndex: 'title',
      key: 'title',
      render: (val: string | null, record: WorkspaceTransactionRow) => (
        <div>
          <div className="font-semibold text-gray-800">{val || '(Không có tiêu đề)'}</div>
          <Tag color="blue" className="mt-1">{record.code}</Tag>
        </div>
      ),
    },
    {
      title: 'LOẠI GIAO DỊCH',
      dataIndex: 'type',
      key: 'type',
      render: (val: string) => val || '—',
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
      title: 'TRẠNG THÁI',
      dataIndex: 'status',
      key: 'status',
      render: (val: string, record: WorkspaceTransactionRow) => (
        <Tag color={statusTagColor(record.statusCode)}>{val || '—'}</Tag>
      ),
    },
    {
      title: 'CHỜ XỬ LÝ BỞI',
      dataIndex: 'nextApprover',
      key: 'nextApprover',
      render: (val: string | null) =>
        val ? (
          <span className="flex items-center gap-1">
            <UserOutlined className="text-gray-400" />
            {val}
          </span>
        ) : (
          '—'
        ),
    },
    {
      title: 'THỜI GIAN CHỜ',
      dataIndex: 'assigneeChangedAt',
      key: 'waitTime',
      render: (_: unknown, record: WorkspaceTransactionRow) => (
        <div className="flex items-center gap-1 text-orange-500 font-medium">
          <ClockCircleOutlined />
          <span>
            {calculateSystemWaitTime(
              record.assigneeChangedAt || record.updatedAt || undefined,
              record.isFinal,
            )}
          </span>
        </div>
      ),
    },
  ];

  const createDropdownItems = CREATE_MENU_ITEMS.map((item) => ({
    key: item.key,
    icon: item.icon,
    label: item.label,
    onClick: () => router.push(item.path),
  }));

  return (
    <div className="p-6">
      {/* Top Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <Title level={2} style={{ margin: 0 }}>Không gian làm việc của tôi</Title>
          <Text type="secondary">Tổng hợp các phiếu và công việc cần xử lý của bạn.</Text>
        </div>
        <Dropdown menu={{ items: createDropdownItems }} placement="bottomRight">
          <Button type="primary" size="large" icon={<PlusOutlined />}>
            Tạo mới...
          </Button>
        </Dropdown>
      </div>

      {/* Row 1 — 4 Focus Action Cards (DECISION-033/034) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {focusCards.map((card) => {
          const isActive = activeFocusFilter === card.key;
          return (
            <Card
              key={card.key}
              className={`shadow-sm cursor-pointer transition-shadow ${card.borderClass} ${
                isActive ? `${card.ringClass} shadow-md` : 'hover:shadow-md'
              }`}
              onClick={() => handleFocusCardClick(card.key)}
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

      {/* Bottom Section — Full-width interactive table (DECISION-033/036) */}
      <Card
        title={
          <span className="font-bold text-gray-800">
            Giao dịch của tôi
            {activeFocusFilter !== 'ALL' && (
              <Tag color="processing" className="ml-2">
                {focusCards.find((c) => c.key === activeFocusFilter)?.label}
              </Tag>
            )}
          </span>
        }
        extra={
          activeFocusFilter !== 'ALL' || typeFilter !== 'ALL' || searchText ? (
            <Button
              icon={<ClearOutlined />}
              onClick={() => {
                setActiveFocusFilter('ALL');
                setTypeFilter('ALL');
                setSearchText('');
              }}
            >
              Xóa bộ lọc
            </Button>
          ) : null
        }
        className="shadow-sm border-gray-200"
      >
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-4">
          <Tabs
            activeKey={typeFilter}
            onChange={(key) => setTypeFilter(key as TypeFilter)}
            items={TYPE_TAB_ITEMS}
            size="small"
            className="mb-0"
          />
          <Input
            allowClear
            prefix={<SearchOutlined className="text-gray-400" />}
            placeholder="Tìm theo tiêu đề hoặc mã phiếu..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="md:w-72"
          />
        </div>
        <Table
          columns={columns}
          dataSource={tableRows}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10, hideOnSinglePage: true, showSizeChanger: false }}
          locale={{ emptyText: 'Không có giao dịch nào khớp bộ lọc' }}
          rowClassName={() => 'cursor-pointer'}
          onRow={(record: WorkspaceTransactionRow) => ({
            onClick: () => router.push(record.targetUrl || `/transaction/${record.code || record.id}`),
          })}
        />
      </Card>
    </div>
  );
}
