'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import { message } from '@/lib/feedback';
import Tag from 'antd/es/tag';
import { PlusOutlined, SearchOutlined, EyeOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';
import DynamicFilter, { FilterFieldConfig } from '@/components/shared/DynamicFilter/DynamicFilter';
import { safeJsonParse } from '@/lib/json';

export default function RequestListPage() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [filterParams, setFilterParams] = useState({ search: '', page: 1, limit: 10, filters: '' });
  const [requestFilterConfig, setRequestFilterConfig] = useState<FilterFieldConfig[]>([]);

  useEffect(() => {
    const fetchFilterConfig = async () => {
      try {
        let res;
        try {
          res = await api.get('/v1/system-config/REQUEST_FILTER');
        } catch (err: any) {
          if (err.response?.status === 404) {
            // Fallback for un-restarted backend
            res = await api.get('/system-config/REQUEST_FILTER');
          } else {
            throw err;
          }
        }
        
        console.log('Filter Config API Response:', res?.data);
        
        let configStr = null;
        if (res?.data?.ConfigValue) configStr = res.data.ConfigValue;
        else if (res?.data?.data?.ConfigValue) configStr = res.data.data.ConfigValue;
        else if (res?.data && typeof res.data === 'string') configStr = res.data;
        else if (res?.data?.value) configStr = res.data.value;

        if (configStr) {
          setRequestFilterConfig(safeJsonParse<FilterFieldConfig[]>(configStr, []));
        } else {
          console.error('ConfigValue not found in response:', res?.data);
        }
      } catch (err) {
        console.error('Failed to load filter config', err);
      }
    };
    fetchFilterConfig();
  }, []);

  const fetchRequests = async (params = filterParams) => {
    setLoading(true);
    try {
      const res = await api.get('/v1/requests', { params });
      setData(res.data.data || res.data);
      setTotal(res.data.meta?.total || res.data.total);
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách tờ trình');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests(filterParams);
  }, [filterParams]);

  const handleTableChange = (pagination: any) => {
  const { formatCurrency } = useSystemFormatter();
    setFilterParams({ ...filterParams, page: pagination.current, limit: pagination.pageSize });
  };

  const columns = [
    { 
      title: 'Mã số', 
      dataIndex: ['TransactionNode', 'TransactionSEQ'], 
      key: 'TransactionSEQ' 
    },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { 
      title: 'Tổng tiền', 
      dataIndex: 'TotalAmount', 
      key: 'TotalAmount',
      render: (val: any) => formatCurrency(Number(val) || 0)
    },
    {
      title: 'Trạng thái', 
      dataIndex: ['TransactionNode', 'StatusName'], 
      key: 'StatusName',
      render: (val: string, record: any) => {
        const cat = record.TransactionNode?.WorkflowStatusNode?.Status?.Category;
        const statusName = record.TransactionNode?.StatusName || val;
        if (!cat) return <Tag color="default">{statusName || 'N/A'}</Tag>;
        return (
          <span style={{
            background: cat.BackgroundColor || '#f0f0f0',
            border: `1px solid ${cat.BorderColor || '#d9d9d9'}`,
            color: cat.TextColor || '#000000',
            padding: '2px 8px',
            borderRadius: '4px',
            fontWeight: 600,
            fontSize: '12px'
          }}>
            {val || 'N/A'}
          </span>
        );
      }
    },
    {
      title: 'Chờ xử lý bởi',
      key: 'Assignee',
      render: (_: any, record: any) => {
        const node = record.TransactionNode;
        if (!node) return '-';
        // In case the API populates relations, try to get the name, otherwise fallback to ID
        return node.CurrentAssignee?.EmployeeName || node.CurrentApprover?.EmployeeName || node.CurrentAssigneeID || node.CurrentApproverID || 'Chưa xác định / Đã xong';
      }
    },
    {
      title: 'Cây phê duyệt',
      dataIndex: ['ApprovalTree', 'Name'],
      key: 'WorkflowName',
      render: (val: string) => val || '-'
    }
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold">Danh sách Tờ trình Mua sắm (Request)</h1>
        <Space>
          <DynamicFilter 
            config={requestFilterConfig} 
            onChange={(filters) => {
              setFilterParams(prev => {
                if (prev.filters === filters) return prev;
                return { ...prev, filters, page: 1 };
              });
            }}
          />
          <Input.Search 
            placeholder="Tìm kiếm tờ trình..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val, page: 1 })} 
            allowClear 
            enterButton={<SearchOutlined />}
            style={{ width: 300 }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => router.push('/request/create')}>
            Tạo mới
          </Button>
        </Space>
      </div>

      <Card className="shadow-sm">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey={(record) => record.id}
          loading={loading}
          pagination={{ current: filterParams.page, pageSize: filterParams.limit, total }}
          onChange={handleTableChange}
          scroll={{ x: 1000 }}
          onRow={(record) => ({
            onClick: () => {
              const target = record.TransactionNode?.TransactionSEQ || record.id;
              router.push(`/request/${target}`);
            },
            className: 'cursor-pointer hover:bg-gray-50'
          })}
        />
      </Card>
    </div>
  );
}
