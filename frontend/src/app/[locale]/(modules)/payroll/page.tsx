'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Tag from 'antd/es/tag';
import { message } from '@/lib/feedback';
import { PlusOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import DynamicFilter, {
  FilterFieldConfig,
} from '@/components/shared/DynamicFilter/DynamicFilter';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import { safeJsonParse } from '@/lib/json';

export default function PayrollListPage() {
  const router = useRouter();
  const { formatCurrency, formatDateTime } = useSystemFormatter();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [filterParams, setFilterParams] = useState({
    search: '',
    page: 1,
    limit: 10,
    filters: '',
  });
  const [dynamicFilterFields, setDynamicFilterFields] = useState<
    FilterFieldConfig[]
  >([]);

  useEffect(() => {
    fetchDynamicFilterConfig();
  }, []);

  useEffect(() => {
    fetchData();
  }, [filterParams]);

  const fetchDynamicFilterConfig = async () => {
    try {
      const res = await api.get('/v1/system-config/PAYROLL_FILTER');
      if (res.data?.data?.ConfigValue) {
        const parsed = safeJsonParse(res.data.data.ConfigValue, []);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDynamicFilterFields(parsed);
        }
      }
    } catch {
      // Fallback filter
      setDynamicFilterFields([
        {
          key: 'tx.StatusName',
          label: 'Trạng thái',
          type: 'api-select',
          apiUrl: '/workflow/status',
          labelField: 'StatusName',
          valueField: 'StatusName',
          defaultOp: 'in',
        },
        {
          key: 'payroll.RequesterID',
          label: 'Người đề nghị',
          type: 'api-select',
          apiUrl: '/org/employees',
          labelField: 'EmployeeName',
          valueField: 'id',
          defaultOp: 'in',
        },
        {
          key: 'payroll.TotalAmount',
          label: 'Tổng tiền (>=)',
          type: 'number',
          defaultOp: 'gte',
        },
      ]);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/v1/payroll', {
        params: {
          search: filterParams.search,
          page: filterParams.page,
          limit: filterParams.limit,
          filters: filterParams.filters,
        },
      });
      if (res.data?.statusCode === 200) {
        setData(res.data.data || []);
        setTotal(res.data.meta?.total || 0);
      }
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Lỗi khi tải danh sách phiếu lương',
      );
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      title: 'Mã số',
      key: 'TransactionSEQ',
      width: 140,
      render: (_: any, record: any) => (
        <span style={{ fontWeight: 600, color: '#1677ff' }}>
          {record.TransactionNode?.TransactionSEQ || '---'}
        </span>
      ),
    },
    {
      title: 'Tiêu đề kỳ lương',
      dataIndex: 'Title',
      key: 'Title',
      render: (text: string, record: any) => (
        <a
          onClick={() => {
            const target = record.TransactionNode?.TransactionSEQ || record.id;
            router.push(`/payroll/${target}`);
          }}
          style={{ fontWeight: 500 }}
        >
          {text}
        </a>
      ),
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'TotalAmount',
      key: 'TotalAmount',
      align: 'right' as const,
      width: 170,
      render: (amount: number) => (
        <span
          style={{
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: '#0958d9',
          }}
        >
          {formatCurrency(Number(amount) || 0)}
        </span>
      ),
    },
    {
      title: 'Người đề nghị',
      key: 'Requester',
      width: 180,
      render: (_: any, record: any) =>
        record.Requester?.EmployeeName ||
        record.Requester?.FullName ||
        '---',
    },
    {
      title: 'Trạng thái',
      key: 'Status',
      width: 160,
      render: (_: any, record: any) => {
        const ws = record.TransactionNode?.WorkflowStatusNode;
        const statusName = ws?.Status?.StatusName || 'DRAFT';
        const color =
          ws?.Status?.Category?.BackgroundColor ||
          (statusName.includes('DUYET') || statusName.includes('PAID')
            ? 'green'
            : statusName.includes('TU_CHOI')
              ? 'red'
              : 'blue');
        return <Tag color={color}>{statusName}</Tag>;
      },
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'CreatedAt',
      key: 'CreatedAt',
      width: 160,
      render: (val: string) => formatDateTime(val),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 90,
      align: 'center' as const,
      render: (_: any, record: any) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          onClick={() => {
            const target = record.TransactionNode?.TransactionSEQ || record.id;
            router.push(`/payroll/${target}`);
          }}
        />
      ),
    },
  ];

  return (
    <div className="p-6">
      <Card variant="borderless">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: 16,
            alignItems: 'center',
          }}
        >
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            Quản lý Chi Lương (Payroll)
          </h2>
          <Space>
            <Input
              placeholder="Tìm theo tiêu đề, mã số..."
              prefix={<SearchOutlined />}
              allowClear
              value={filterParams.search}
              onChange={(e) =>
                setFilterParams({
                  ...filterParams,
                  search: e.target.value,
                  page: 1,
                })
              }
              style={{ width: 260 }}
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => router.push('/payroll/create')}
            >
              Tạo phiếu lương
            </Button>
          </Space>
        </div>

        {dynamicFilterFields.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <DynamicFilter
              config={dynamicFilterFields}
              onChange={(filtersJSON: string) =>
                setFilterParams({ ...filterParams, filters: filtersJSON, page: 1 })
              }
            />
          </div>
        )}

        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{
            current: filterParams.page,
            pageSize: filterParams.limit,
            total,
            showSizeChanger: true,
            onChange: (page, limit) =>
              setFilterParams({ ...filterParams, page, limit }),
          }}
          onRow={(record) => ({
            onClick: () => {
              const target = record.TransactionNode?.TransactionSEQ || record.id;
              router.push(`/payroll/${target}`);
            },
            style: { cursor: 'pointer' },
          })}
        />
      </Card>
    </div>
  );
}
