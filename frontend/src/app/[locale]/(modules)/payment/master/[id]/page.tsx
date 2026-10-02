'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Tag from 'antd/es/tag';
import Statistic from 'antd/es/statistic';
import Skeleton from 'antd/es/skeleton';
import Table from 'antd/es/table';
import { message } from '@/lib/feedback';
import { useRouter, useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import api from '@/lib/axios';
import { PlusOutlined, FileTextOutlined, AppstoreOutlined, MessageOutlined, PaperClipOutlined, EyeOutlined } from '@ant-design/icons';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import { AttachmentManager } from '@/components/shared/AttachmentManager';
import { CommentBox } from '@/components/shared/CommentBox';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import { WorkflowStatusTag } from '@/components/workflow/WorkflowStatusTag';
import ChildPaymentModal from './ChildPaymentModal';

const WorkflowProcessModal = dynamic(
  () =>
    import('@/components/workflow/WorkflowProcessModal').then(
      (mod) => mod.WorkflowProcessModal,
    ),
  { ssr: false },
);

export default function PaymentMasterDetailPage() {
  const { formatCurrency } = useSystemFormatter();
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [statusName, setStatusName] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);
  const [isChildModalOpen, setIsChildModalOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [watcherCount, setWatcherCount] = useState<number>(0);

  useEffect(() => {
    if (id) {
      fetchData();
      fetchEmployees();
    }
  }, [id]);

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/org/employees', { params: { active: true } });
      setEmployees(res.data.items || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Profile Data (or Master Payment)
      const dataRes = await api.get(`/v1/payments/${id}`);
      const pmData = dataRes.data.data || dataRes.data;
      setProfile(pmData);
      form.setFieldsValue(pmData);

      const txNode = pmData.TransactionNode;
      if (txNode) {
        setStatus(txNode.StatusCode);
        setStatusName(txNode.StatusName || txNode.StatusCode);
        setTransactionNodeId(txNode.id);
        fetchTransitions(txNode.id);
        fetchHistory(txNode.id);
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải thông tin Hồ sơ Hợp đồng');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransitions = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(res.data.data || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(res.data.data || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/payments/${id}/submit`, {
        transitionId,
        comment: 'Đã xử lý qua Master',
      });
      message.success('Chuyển trạng thái thành công');
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi chuyển trạng thái');
    } finally {
      setActionLoading(false);
    }
  };

  const childColumns = [
    {
      title: 'STT',
      key: 'stt',
      width: 60,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: 'Mã đợt / Tiêu đề',
      dataIndex: 'Title',
      key: 'Title',
      render: (text: string, record: any) => (
        <div>
          <div className="font-semibold text-blue-600 cursor-pointer" onClick={() => router.push(`/payment/${record.TransactionNode?.TransactionSEQ || record.id}`)}>
            {text}
          </div>
          <div className="text-xs text-gray-400">
            {record.TransactionNode?.TransactionSEQ || record.id}
          </div>
        </div>
      ),
    },
    {
      title: 'Số tiền thanh toán',
      dataIndex: 'TotalAmount',
      key: 'TotalAmount',
      align: 'right' as const,
      render: (val: number) => (
        <span className="font-semibold text-gray-800">
          {formatCurrency(Number(val || 0))}
        </span>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'Status',
      align: 'center' as const,
      render: (_: any, record: any) => {
        const code = record.TransactionNode?.StatusCode || 'DRAFT';
        const name = record.TransactionNode?.StatusName || code;
        let color = 'default';
        if (code === 'APPROVED') color = 'green';
        if (code === 'PENDING') color = 'blue';
        if (code === 'REJECTED') color = 'red';
        return <Tag color={color}>{name}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      align: 'center' as const,
      render: (_: any, record: any) => (
        <Button
          type="link"
          size="small"
          onClick={() => router.push(`/payment/${record.TransactionNode?.TransactionSEQ || record.id}`)}
        >
          Xem chi tiết
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Card className="shadow-sm">
          <Skeleton active avatar paragraph={{ rows: 2 }} />
        </Card>
        <Card className="shadow-sm">
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      </div>
    );
  }

  const totalAmount = Number(profile?.PaymentProfile?.TotalAmount || profile?.TotalAmount || 0);
  const paidAmount = Number(profile?.PaymentProfile?.PaidAmount || 0);
  const remainingAmount = Number(profile?.PaymentProfile?.RemainingAmount || Math.max(0, totalAmount - paidAmount));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            Hồ sơ Hợp đồng: {profile?.Title || profile?.TransactionNode?.TransactionSEQ || 'N/A'}
            <WorkflowStatusTag
              status={status}
              statusNode={profile?.TransactionNode?.WorkflowStatusNode}
            />
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Quản lý kế hoạch giải ngân và theo dõi công nợ chi tiết theo từng đợt
          </p>
        </div>
        <Space>
          {availableTransitions.map((t) => (
            <Button
              key={t.id}
              type="primary"
              loading={actionLoading}
              onClick={() => handleTransition(t.id)}
            >
              {t.TransitionName}
            </Button>
          ))}
          {transactionNodeId && (
            <Button onClick={() => setIsWfOpen(true)}>Sơ đồ Quy trình</Button>
          )}
          {transactionNodeId && (
            <Button onClick={() => setIsChangeLogOpen(true)}>Nhật ký thay đổi</Button>
          )}
          <Button onClick={() => router.push('/payment')}>
            Quay lại
          </Button>
        </Space>
      </div>

      {/* Main Grid Layout (16 - 8) */}
      <Row gutter={24}>
        {/* Left Column (16) */}
        <Col span={16}>
          {/* Card 1: Metric Overview */}
          <Card title="Tổng quan Công nợ Hợp đồng" className="mb-6 shadow-sm">
            <Row gutter={16}>
              <Col span={8}>
                <Card variant="borderless" className="bg-blue-50/50">
                  <Statistic
                    title="Tổng giá trị Hợp đồng"
                    value={totalAmount}
                    precision={0}
                    styles={{ content: { color: '#1677ff', fontWeight: 700 } }}
                    suffix="VNĐ"
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card variant="borderless" className="bg-green-50/50">
                  <Statistic
                    title="Đã thanh toán"
                    value={paidAmount}
                    precision={0}
                    styles={{ content: { color: '#52c41a', fontWeight: 700 } }}
                    suffix="VNĐ"
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card variant="borderless" className="bg-orange-50/50">
                  <Statistic
                    title="Công nợ còn lại"
                    value={remainingAmount}
                    precision={0}
                    styles={{ content: { color: '#fa8c16', fontWeight: 700 } }}
                    suffix="VNĐ"
                  />
                </Card>
              </Col>
            </Row>
          </Card>

          {/* Card 2: General Form Info */}
          <CollapsibleCard 
            title="Thông tin Hợp đồng" 
            icon={<FileTextOutlined />}
            className="mb-6"
          >
            <Form form={form} layout="vertical" disabled={true}>
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item name="Title" label="Tên Hợp đồng / Dự án">
                    <Input />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="Người đề nghị">
                    <Input
                      value={profile?.Requester?.EmployeeName || 'N/A'}
                      disabled
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Kế toán phụ trách">
                    <Input
                      value={profile?.Accountant?.EmployeeName || 'N/A'}
                      disabled
                    />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="Cây phê duyệt">
                    <Input
                      value={
                        profile?.TransactionNode?.ApprovalTree?.TreeName ||
                        'N/A'
                      }
                      disabled
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Loại chứng từ">
                    <Input
                      value={
                        profile?.TransactionNode?.TransactionType
                          ?.TransactionTypeName || 'Hồ sơ thanh toán (Master)'
                      }
                      disabled
                    />
                  </Form.Item>
                </Col>
              </Row>
            </Form>
          </CollapsibleCard>

          {/* Card 3: Child Payments Table */}
          <CollapsibleCard
            title="Danh sách các đợt thanh toán (Child)"
            icon={<AppstoreOutlined />}
            badgeCount={profile?.PaymentProfile?.Payments?.length || 0}
            className="mb-6"
            extra={
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => setIsChildModalOpen(true)}
              >
                Tạo đợt mới
              </Button>
            }
          >
            <Table
              dataSource={profile?.PaymentProfile?.Payments || []}
              columns={childColumns}
              rowKey="id"
              pagination={{ pageSize: 5 }}
            />
          </CollapsibleCard>

          {transactionNodeId && (
            <CollapsibleCard 
              title="Bình luận & Thảo luận" 
              icon={<MessageOutlined />}
              className="mb-6"
            >
              <CommentBox referenceModel="Transaction" referenceId={transactionNodeId} bordered={false} />
            </CollapsibleCard>
          )}
        </Col>

        {/* Right Column (8) */}
        <Col span={8}>
          <TransactionProgressCard
            transactionNode={profile?.TransactionNode}
            history={history}
            status={statusName}
            employees={employees}
            isFinal={profile?.IsFinal}
          />
          {transactionNodeId && (
            <>
              <div className="mt-4">
                <CollapsibleCard 
                  title="Người theo dõi" 
                  icon={<EyeOutlined />}
                  badgeCount={watcherCount}
                  defaultOpen={false}
                >
                  <WatcherWidget 
                    transactionId={transactionNodeId} 
                    bordered={false} 
                    onCountChange={setWatcherCount}
                  />
                </CollapsibleCard>
              </div>
              <div className="mt-4">
                <CollapsibleCard 
                  title="Tệp đính kèm" 
                  icon={<PaperClipOutlined />}
                >
                  <AttachmentManager referenceModel="Transaction" referenceId={transactionNodeId} bordered={false} />
                </CollapsibleCard>
              </div>
            </>
          )}
        </Col>
      </Row>

      {/* Modals & Drawers */}
      <ChildPaymentModal
        open={isChildModalOpen}
        onCancel={() => setIsChildModalOpen(false)}
        onSuccess={() => {
          setIsChildModalOpen(false);
          fetchData();
        }}
        masterProfile={profile}
        remainingAmount={remainingAmount}
        employees={employees}
      />
      <WorkflowProcessModal
        open={isWfOpen}
        onCancel={() => setIsWfOpen(false)}
        transactionId={transactionNodeId}
      />
      <ChangeLogDrawer
        isOpen={isChangeLogOpen}
        onClose={() => setIsChangeLogOpen(false)}
        transactionId={transactionNodeId}
        currentStatusName={statusName}
        fieldLabels={{
          Title: 'Tên Hợp đồng',
          TotalAmount: 'Tổng giá trị Hợp đồng',
          BudgetPeriodID: 'Nguồn ngân sách',
          ApprovalTreeID: 'Cây phê duyệt',
        }}
      />
    </div>
  );
}
