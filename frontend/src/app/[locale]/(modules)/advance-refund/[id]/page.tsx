'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import { message } from '@/lib/feedback';
import Space from 'antd/es/space';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Tag from 'antd/es/tag';
import Skeleton from 'antd/es/skeleton';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { FileTextOutlined, InfoCircleOutlined, MessageOutlined, PaperClipOutlined, EyeOutlined } from '@ant-design/icons';
import { AttachmentManager } from '@/components/shared/AttachmentManager';
import { CommentBox } from '@/components/shared/CommentBox';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import { WorkflowStatusTag } from '@/components/workflow/WorkflowStatusTag';
import { numberToWords } from '@/utils/numberToWords';

interface EmployeeOption {
  id?: string;
  EmployeeName?: string;
}

interface RefundDetail {
  id: string;
  Title?: string;
  Amount?: number;
  Method?: string;
  Reason?: string;
  IsFinal?: boolean;
  StatusPropertiesJSON?: { stopTimer?: boolean | string };
  Advance?: {
    Title?: string;
    TransactionNode?: { TransactionSEQ?: string };
  };
  Requester?: { EmployeeName?: string };
  TransactionNode?: {
    id?: string;
    StatusCode?: string;
    StatusName?: string;
    CurrentAssigneeID?: string;
    CurrentApproverID?: string;
    UpdatedAt?: string;
    CreatedAt?: string;
    AssigneeChangedAt?: string;
    TransactionType?: { TransactionTypeName?: string };
    ApprovalTree?: { TreeName?: string };
    WorkflowStatusNode?: any;
  };
}

interface TransitionOption {
  id: string;
  TransitionName: string;
}

interface HistoryItem {
  ToStatus?: { StatusName: string };
  ToStatusName?: string;
}

const METHOD_LABELS: Record<string, string> = {
  CASH: 'Tiền mặt',
  BANK: 'Chuyển khoản',
  SALARY_DEDUCTION: 'Cấn trừ lương',
};

export default function AdvanceRefundDetailPage() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [refund, setRefund] = useState<RefundDetail | null>(null);
  const [status, setStatus] = useState<string>('');
  const [statusName, setStatusName] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<TransitionOption[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [watcherCount, setWatcherCount] = useState<number>(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (id) {
        void fetchData();
      }
      void fetchEmployees();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function fetchEmployees() {
    try {
      const res = await api.get('/org/employees', { params: { active: true } });
      setEmployees(res.data.items || res.data || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchData() {
    setLoading(true);
    try {
      const dataRes = await api.get(`/v1/advance-refund/${id}`);
      const rfData = dataRes.data?.data || dataRes.data;
      setRefund(rfData);

      const txNode = rfData.TransactionNode;
      if (txNode) {
        setStatus(txNode.StatusCode);
        setStatusName(txNode.StatusName || txNode.StatusCode);
        setTransactionNodeId(txNode.id);
        fetchTransitions(txNode.id);
        fetchHistory(txNode.id);
      } else {
        setStatus('N/A');
        setStatusName('N/A');
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải chi tiết phiếu thu hồi tạm ứng');
    } finally {
      setLoading(false);
    }
  }

  async function fetchTransitions(txId: string) {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchHistory(txId: string) {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  }

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/advance-refund/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
      message.success('Thực hiện hành động thành công');
      fetchData();
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      message.error(e.response?.data?.message || 'Có lỗi khi thực hiện hành động');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <Card className="shadow-sm">
          <Skeleton active avatar paragraph={{ rows: 2 }} />
        </Card>
        <Row gutter={24}>
          <Col span={16}>
            <Card className="shadow-sm mb-6">
              <Skeleton active paragraph={{ rows: 6 }} />
            </Card>
          </Col>
          <Col span={8}>
            <Card className="shadow-sm">
              <Skeleton active paragraph={{ rows: 4 }} />
            </Card>
          </Col>
        </Row>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          Chi tiết Phiếu Thu hồi Tạm ứng
          <WorkflowStatusTag
            status={status}
            statusNode={refund?.TransactionNode?.WorkflowStatusNode}
          />
        </h1>
        <Space>
          {availableTransitions.map(t => (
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
            <Button type="default" className="border-purple-500 text-purple-600 font-medium" onClick={() => setIsChangeLogOpen(true)}>Nhật ký thay đổi</Button>
          )}
          <Button onClick={() => router.push('/advance-refund')}>Quay lại</Button>
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form layout="vertical" disabled={true}>
            <CollapsibleCard 
              title="Thông tin chung" 
              icon={<FileTextOutlined />}
              className="mb-6"
            >
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item label="Tiêu đề / Lý do">
                    <Input value={refund?.Title || 'N/A'} />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="Phiếu tạm ứng gốc">
                    <Input
                      value={
                        refund?.Advance?.TransactionNode?.TransactionSEQ
                          ? `${refund.Advance.TransactionNode.TransactionSEQ} — ${refund.Advance.Title || ''}`
                          : refund?.Advance?.Title || 'N/A'
                      }
                      disabled
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Loại chứng từ">
                    <Input value={refund?.TransactionNode?.TransactionType?.TransactionTypeName || 'N/A'} disabled />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="Người đề xuất">
                    <Input value={refund?.Requester?.EmployeeName || 'N/A'} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Phương thức hoàn ứng">
                    <Input value={refund?.Method ? METHOD_LABELS[refund.Method] || refund.Method : 'N/A'} disabled />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="Cây phê duyệt">
                    <Input value={refund?.TransactionNode?.ApprovalTree?.TreeName || 'N/A'} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Trạng thái">
                    <Input value={statusName || 'N/A'} disabled />
                  </Form.Item>
                </Col>
              </Row>

              <div className="mt-6 pt-6 border-t border-gray-150">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-semibold text-gray-700">Số tiền hoàn ứng:</span>
                  <span className="text-xl font-bold text-gray-800 tabular-nums">
                    {formatCurrency(Number(refund?.Amount || 0))}
                  </span>
                </div>
                {Number(refund?.Amount || 0) > 0 && (
                  <div className="text-xs text-gray-500 italic mt-1">
                    (Bằng chữ: {numberToWords(Number(refund?.Amount || 0))} đồng)
                  </div>
                )}
              </div>
            </CollapsibleCard>

            <CollapsibleCard 
              title="Lý do thu hồi" 
              icon={<InfoCircleOutlined />}
              className="mb-6"
            >
              <p className="text-gray-700 whitespace-pre-wrap">{refund?.Reason || 'Không có lý do'}</p>
            </CollapsibleCard>
          </Form>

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

        <Col span={8}>
          <TransactionProgressCard
            transactionNode={refund?.TransactionNode}
            history={history}
            status={statusName}
            employees={employees}
            isFinal={refund?.IsFinal || refund?.StatusPropertiesJSON?.stopTimer === true || refund?.StatusPropertiesJSON?.stopTimer === 'true'}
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

      <WorkflowProcessModal
        open={isWfOpen}
        onCancel={() => setIsWfOpen(false)}
        transactionId={transactionNodeId}
      />
      <ChangeLogDrawer
        isOpen={isChangeLogOpen}
        onClose={() => setIsChangeLogOpen(false)}
        transactionId={transactionNodeId}
        currentStatusName={history.length > 0 ? (history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName) : statusName}
        fieldLabels={{
          Title: 'Tiêu đề / Lý do',
          AdvanceID: 'Phiếu tạm ứng',
          Amount: 'Số tiền hoàn ứng',
          Method: 'Phương thức hoàn ứng',
          Reason: 'Lý do',
          RequesterID: 'Người đề xuất',
        }}
      />
    </div>
  );
}