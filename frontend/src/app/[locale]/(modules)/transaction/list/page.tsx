'use client';
import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import message from 'antd/es/message';
import { PartitionOutlined, SearchOutlined, EyeOutlined, BuildOutlined } from '@ant-design/icons';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { TransactionGraphModal } from '@/components/transaction/TransactionGraphModal';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import { useRouter } from 'next/navigation';
import { usePermissions } from '@/hooks/usePermissions';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

export default function TransactionListPage() {
  const router = useRouter();
  const [filterParams, setFilterParams] = useState({ search: '', page: 1, limit: 10 });
  const [graphModalOpen, setGraphModalOpen] = useState(false);
  const [wfModalOpen, setWfModalOpen] = useState(false);
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  const { canRead } = usePermissions('/transaction/list');
  const { formatDateTime } = useSystemFormatter();

  const qs = new URLSearchParams({
    page: String(filterParams.page),
    limit: String(filterParams.limit),
    search: filterParams.search,
  }).toString();

  const { data: response, error, isLoading: loading } = useSWR(
    canRead ? `/v1/transactions?${qs}` : null,
    fetcher
  );

  if (error) {
    message.error(error.response?.data?.message || 'Không thể tải danh sách giao dịch');
  }

  const data = response?.data || [];
  const total = response?.total || 0;

  if (!canRead) {
    return (
      <div className="p-6">
        <Card title={<><PartitionOutlined /> Cấu hình Giao dịch</>}>
          <div className="text-red-500 text-center py-8">
            Bạn không có quyền xem thông tin giao dịch. Vui lòng liên hệ quản trị viên.
          </div>
        </Card>
      </div>
    );
  }

  const handleTableChange = (pagination: any) => {
    setFilterParams({ ...filterParams, page: pagination.current, limit: pagination.pageSize });
  };

  const handleViewGraph = (id: string) => {
    setSelectedTxId(id);
    setGraphModalOpen(true);
  };

  const handleViewWorkflow = (id: string) => {
    setSelectedTxId(id);
    setWfModalOpen(true);
  };

  const handleViewDetail = (record: any) => {
    // For now we assume TRANSFER, you could dynamically route based on TransactionTypeCode
    if (record.TransactionTypeCode === 'TRANSFER' || !record.TransactionTypeCode) {
      router.push(`/budget/transfers/${record.id || record.id}`);
    } else {
      message.info(`Chưa có trang chi tiết cho loại ${record.TransactionTypeCode}`);
    }
  };

  const columns = [
    { title: 'Mã số', dataIndex: 'TransactionSEQ', key: 'TransactionSEQ' },
    { title: 'Tiêu đề', dataIndex: 'Title', key: 'Title' },
    { title: 'Loại Giao dịch', dataIndex: 'TransactionTypeName', key: 'TransactionTypeName' },
    { title: 'Trạng thái', dataIndex: 'StatusName', key: 'StatusName' },
    { title: 'Quy trình', dataIndex: 'WorkflowName', key: 'WorkflowName' },
    { 
      title: 'Ngày tạo', 
      dataIndex: 'CreationTimestamp', 
      key: 'CreationTimestamp',
      render: (val: string) => val ? formatDateTime(val) : ''
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button 
            icon={<PartitionOutlined />} 
            onClick={() => handleViewGraph(record.id || record.id)}
            title="Sơ đồ DAG (Liên kết giao dịch)"
          >
            DAG Giao dịch
          </Button>
          <Button 
            icon={<BuildOutlined />} 
            onClick={() => handleViewWorkflow(record.id || record.id)}
            title="Sơ đồ Quy trình duyệt"
          >
            Sơ đồ Quy trình
          </Button>
          <Button 
            icon={<EyeOutlined />} 
            onClick={() => handleViewDetail(record)}
            title="Chi tiết" 
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <PartitionOutlined /> Danh sách Giao dịch
        </h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm giao dịch..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val, page: 1 })} 
            allowClear 
            enterButton={<SearchOutlined />}
            style={{ width: 300 }}
          />
        </Space>
      </div>

      <Card className="shadow-sm">
        <Table 
          columns={columns} 
          dataSource={data} 
          rowKey={(record) => record.id || record.id}
          loading={loading}
          pagination={{ current: filterParams.page, pageSize: filterParams.limit, total }}
          onChange={handleTableChange}
        />
      </Card>

      <TransactionGraphModal 
        open={graphModalOpen}
        onCancel={() => setGraphModalOpen(false)}
        transactionId={selectedTxId}
      />
      
      <WorkflowProcessModal
        open={wfModalOpen}
        onCancel={() => setWfModalOpen(false)}
        transactionId={selectedTxId}
      />
    </div>
  );
}
