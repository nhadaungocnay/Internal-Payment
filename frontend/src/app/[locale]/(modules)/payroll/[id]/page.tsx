'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Button from 'antd/es/button';
import Card from 'antd/es/card';
import Space from 'antd/es/space';
import Table from 'antd/es/table';
import Select from 'antd/es/select';
import Tag from 'antd/es/tag';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import { message } from '@/lib/feedback';
import Modal from 'antd/es/modal';
import Alert from 'antd/es/alert';
import {
  FileTextOutlined,
  HistoryOutlined,
  ArrowLeftOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import api from '@/lib/axios';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import { AttachmentManager } from '@/components/shared/AttachmentManager';
import { CommentBox } from '@/components/shared/CommentBox';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import { numberToWords } from '@/utils/numberToWords';

export default function PayrollDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const { formatCurrency, formatDateTime } = useSystemFormatter();

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [payroll, setPayroll] = useState<any>(null);
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [watcherCount, setWatcherCount] = useState<number>(0);

  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);

  useEffect(() => {
    if (id) {
      fetchPayrollDetail();
    }
  }, [id]);

  const fetchPayrollDetail = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/v1/payroll/${id}`);
      if (res.data?.statusCode === 200 || res.data?.data) {
        const data = res.data.data || res.data;
        setPayroll(data);

        const txId = data.TransactionNodeID || data.TransactionNode?.id;
        if (txId) {
          fetchWorkflowData(txId);
        }
      }
    } catch (err: any) {
      message.error(
        err.response?.data?.message || 'Lỗi khi tải chi tiết phiếu lương',
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkflowData = async (txId: string) => {
    try {
      const [transRes, histRes] = await Promise.all([
        api.get(`/v1/transactions/${txId}/available-transitions`),
        api.get(`/v1/transactions/${txId}/history`),
      ]);
      setAvailableTransitions(transRes.data?.data || transRes.data || []);
      setHistory(histRes.data?.data || histRes.data || []);
    } catch {
      // ignore
    }
  };

  const handleTransition = async (transition: any) => {
    Modal.confirm({
      title: `Xác nhận thực hiện: ${transition.TransitionName || 'Chuyển bước'}`,
      content: 'Hệ thống sẽ kiểm tra hạn mức ngân sách và xử lý phê duyệt.',
      okText: 'Xác nhận',
      cancelText: 'Hủy',
      onOk: async () => {
        try {
          setActionLoading(true);
          await api.post(`/v1/payroll/${payroll.id}/submit`, {
            transitionId: transition.id,
          });
          message.success('Thực hiện chuyển bước thành công');
          await fetchPayrollDetail();
        } catch (err: any) {
          message.error(
            err.response?.data?.message || 'Lỗi khi thực hiện phê duyệt/chuyển bước',
          );
          // Refresh to see updated BudgetCheckStatus tags
          fetchPayrollDetail();
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  if (loading && !payroll) {
    return <div style={{ padding: 24 }}>Đang tải thông tin phiếu lương...</div>;
  }

  if (!payroll) {
    return (
      <div style={{ padding: 24 }}>
        <Alert
          message="Không tìm thấy phiếu lương"
          type="error"
          showIcon
          action={
            <Button onClick={() => router.push('/payroll')}>
              Quay lại danh sách
            </Button>
          }
        />
      </div>
    );
  }

  const tx = payroll.TransactionNode || {};
  const ws = tx.WorkflowStatusNode || {};
  const statusName = ws.Status?.StatusName || 'DRAFT';
  const totalAmount = Number(payroll.TotalAmount) || 0;
  const totalAmountText =
    payroll.TotalAmountText || numberToWords(totalAmount);

  const detailColumns = [
    {
      title: 'STT',
      dataIndex: 'SortOrder',
      key: 'SortOrder',
      width: 60,
      align: 'center' as const,
      render: (val: number, _: any, index: number) => (
        <strong>{val !== undefined ? val : index + 1}</strong>
      ),
    },
    {
      title: 'Nội dung chi lương',
      dataIndex: 'Description',
      key: 'Description',
      width: '30%',
    },
    {
      title: 'Mã Kỳ Ngân Sách',
      key: 'BudgetPeriodCode',
      width: '18%',
      render: (_: any, record: any) =>
        record.BudgetPeriod?.BudgetPeriodCode || record.BudgetPeriodID || '---',
    },
    {
      title: 'Tên Kỳ Ngân Sách',
      key: 'BudgetPeriodName',
      width: '25%',
      render: (_: any, record: any) =>
        record.BudgetPeriod?.BudgetPeriodName ||
        `${record.BudgetPeriod?.Budget?.BudgetName || ''} - ${record.BudgetPeriod?.Period?.PeriodName || ''}` ||
        '---',
    },
    {
      title: 'Số tiền',
      dataIndex: 'Amount',
      key: 'Amount',
      align: 'right' as const,
      width: '15%',
      render: (val: number) => (
        <span
          style={{
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: '#0958d9',
          }}
        >
          {formatCurrency(Number(val) || 0)}
        </span>
      ),
    },
    {
      title: 'Kiểm tra NS',
      dataIndex: 'BudgetCheckStatus',
      key: 'BudgetCheckStatus',
      align: 'center' as const,
      width: 140,
      render: (status: string) => {
        if (status === 'SUFFICIENT') {
          return (
            <Tag color="success" icon={<CheckCircleOutlined />}>
              Đủ ngân sách
            </Tag>
          );
        }
        if (status === 'INSUFFICIENT') {
          return (
            <Tag color="error" icon={<CloseCircleOutlined />}>
              Thiếu ngân sách
            </Tag>
          );
        }
        return (
          <Tag color="default" icon={<ClockCircleOutlined />}>
            Chưa kiểm tra
          </Tag>
        );
      },
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 16,
        }}
      >
        <Space align="center">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => router.push('/payroll')}
          >
            Danh sách
          </Button>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
            {payroll.Title}
          </h2>
          <Tag color="blue" style={{ fontSize: 13, padding: '2px 8px' }}>
            {tx.TransactionSEQ || '---'}
          </Tag>
          <Tag color="geekblue" style={{ fontSize: 13, padding: '2px 8px' }}>
            {statusName}
          </Tag>
        </Space>
        <Space>
          <Button
            icon={<EyeOutlined />}
            onClick={() => setIsWfOpen(true)}
          >
            Sơ đồ quy trình
          </Button>
          <Button
            icon={<HistoryOutlined />}
            onClick={() => setIsChangeLogOpen(true)}
          >
            Lịch sử thay đổi
          </Button>
        </Space>
      </div>

      <Row gutter={24}>
        {/* Left 16: Master + Detail Table + Attachments + Comments */}
        <Col xs={24} lg={16}>
          {/* Master Info Card */}
          <CollapsibleCard
            title="Thông tin chung Phiếu Lương"
            icon={<FileTextOutlined />}
            defaultOpen={true}
          >
            <Row gutter={[16, 12]}>
              <Col span={12}>
                <span style={{ color: '#8c8c8c' }}>Người đề nghị (HR): </span>
                <strong>
                  {payroll.Requester?.EmployeeName ||
                    payroll.Requester?.FullName ||
                    '---'}
                </strong>
              </Col>
              <Col span={12}>
                <span style={{ color: '#8c8c8c' }}>Ngày tạo: </span>
                <strong>{formatDateTime(payroll.CreatedAt)}</strong>
              </Col>
              <Col span={24}>
                <span style={{ color: '#8c8c8c' }}>Mô tả: </span>
                <span>{payroll.Description || 'Không có mô tả'}</span>
              </Col>
              <Col span={24}>
                <div
                  style={{
                    background: '#f6ffed',
                    border: '1px solid #b7eb8f',
                    padding: '12px 16px',
                    borderRadius: 8,
                    marginTop: 8,
                  }}
                >
                  <div style={{ fontSize: 13, color: '#389e0d' }}>
                    Tổng tiền chi lương:
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      color: '#135200',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatCurrency(totalAmount)}
                  </div>
                  {totalAmountText && (
                    <div
                      style={{
                        fontSize: 13,
                        fontStyle: 'italic',
                        color: '#52c41a',
                        marginTop: 2,
                      }}
                    >
                      (Bằng chữ: {totalAmountText} đồng)
                    </div>
                  )}
                </div>
              </Col>
            </Row>
          </CollapsibleCard>

          {/* Detail Table Card */}
          <div style={{ marginTop: 16 }}>
            <CollapsibleCard
              title={`Danh sách Phân bổ Ngân sách (${payroll.Details?.length || 0} dòng)`}
              icon={<FileTextOutlined />}
              defaultOpen={true}
            >
              <Table
                rowKey="id"
                columns={detailColumns}
                dataSource={payroll.Details || []}
                pagination={false}
                summary={() => (
                  <Table.Summary fixed>
                    <Table.Summary.Row style={{ background: '#fafafa' }}>
                      <Table.Summary.Cell index={0} colSpan={4} align="right">
                        <strong>Tổng cộng:</strong>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={1} align="right">
                        <strong
                          style={{
                            color: '#0958d9',
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {formatCurrency(totalAmount)}
                        </strong>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={2} />
                    </Table.Summary.Row>
                  </Table.Summary>
                )}
              />
            </CollapsibleCard>
          </div>

          {/* Attachment Manager */}
          <div style={{ marginTop: 16 }}>
            <AttachmentManager
              referenceModel="Payroll"
              referenceId={payroll.id}
            />
          </div>

          {/* Comment Box */}
          <div style={{ marginTop: 16 }}>
            <CommentBox
              referenceModel="Payroll"
              referenceId={payroll.id}
            />
          </div>
        </Col>

        {/* Right 8: Progress + Dynamic Actions + Watchers */}
        <Col xs={24} lg={8}>
          {/* Dynamic Workflow Actions */}
          <Card title="Thao tác Phê duyệt / Chuyển bước" variant="borderless">
            {availableTransitions.length === 0 ? (
              <p style={{ color: '#8c8c8c', margin: 0 }}>
                Không có thao tác nào khả dụng cho trạng thái hiện tại hoặc bạn không có quyền phê duyệt.
              </p>
            ) : (
              <Space direction="vertical" style={{ width: '100%' }}>
                {availableTransitions.map((t) => (
                  <Button
                    key={t.id}
                    type="primary"
                    block
                    loading={actionLoading}
                    onClick={() => handleTransition(t)}
                  >
                    {t.TransitionName || 'Thực hiện'}
                  </Button>
                ))}
              </Space>
            )}
          </Card>

          {/* Transaction Progress Card */}
          <div style={{ marginTop: 16 }}>
            <TransactionProgressCard
              transactionNode={tx}
              history={history}
              status={statusName}
            />
          </div>

          {/* Watcher Widget */}
          <div style={{ marginTop: 16 }}>
            <WatcherWidget
              transactionId={payroll.TransactionNodeID}
              onCountChange={setWatcherCount}
            />
          </div>
        </Col>
      </Row>

      {/* Workflow Process Modal */}
      {tx.id && (
        <WorkflowProcessModal
          open={isWfOpen}
          onCancel={() => setIsWfOpen(false)}
          transactionId={tx.id}
        />
      )}

      {/* Change Log Drawer */}
      {tx.id && (
        <ChangeLogDrawer
          isOpen={isChangeLogOpen}
          onClose={() => setIsChangeLogOpen(false)}
          transactionId={tx.id}
        />
      )}
    </div>
  );
}
