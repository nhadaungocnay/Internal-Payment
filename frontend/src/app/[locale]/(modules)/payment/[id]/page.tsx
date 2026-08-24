'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import message from 'antd/es/message';
import Space from 'antd/es/space';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Tag from 'antd/es/tag';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { FileTextOutlined, AppstoreOutlined, MessageOutlined, PaperClipOutlined, EyeOutlined } from '@ant-design/icons';
import { AttachmentManager } from '@/components/shared/AttachmentManager';
import { CommentBox } from '@/components/shared/CommentBox';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import { PaymentCreateForm } from '@/features/payment/PaymentCreateForm';
import { WorkflowStatusTag } from '@/components/workflow/WorkflowStatusTag';
import { numberToWords } from '@/utils/numberToWords';

interface EmployeeOption {
  id?: string;
  EmployeeName?: string;
}

export default function PaymentDetailPage() {
  const { formatCurrency } = useSystemFormatter();
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [payment, setPayment] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);
  const [statusName, setStatusName] = useState<string>('');
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [watcherCount, setWatcherCount] = useState<number>(0);

  useEffect(() => {
    if (id) {
      fetchData();
    }
    fetchEmployees();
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
      const dataRes = await api.get(`/v1/payments/${id}`);
      const pmData = dataRes.data.data || dataRes.data;
      setPayment(pmData);
      form.setFieldsValue(pmData);

      const txNode = pmData.TransactionNode;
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
      message.error('Lỗi khi tải chi tiết phiếu thanh toán');
    } finally {
      setLoading(false);
    }
  }

  async function fetchTransitions(txId: string) {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(res.data.data || res.data || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchHistory(txId: string) {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(res.data.data || res.data || []);
    } catch (e) {
      console.error(e);
    }
  }

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/payments/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
      message.success('Thực hiện hành động thành công');
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi thực hiện hành động');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setActionLoading(true);
      await api.put(`/v1/payments/${id}`, values);
      message.success('Cập nhật thành công');
      setIsEditing(false);
      fetchData();
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="p-6">Đang tải dữ liệu...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {!isEditing && (
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">
            Chi tiết: <span className="text-blue-600 font-bold font-mono">{payment?.TransactionNode?.TransactionSEQ || 'Phiếu Thanh toán'}</span>
          </h1>
          <Space>
            {(payment?.TransactionNode?.WorkflowStatusNode?.PropertiesJSON?.editable === true || 
              payment?.TransactionNode?.WorkflowStatusNode?.PropertiesJSON?.editable === 'true' || 
              status === 'DRAFT' || 
              status === 'REJECTED') && (
              <Button type="default" onClick={() => setIsEditing(true)}>Sửa</Button>
            )}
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
            <Button onClick={() => router.push('/payment')}>Quay lại</Button>
          </Space>
        </div>
      )}

      {isEditing ? (
        <div className="mt-2">
          <PaymentCreateForm 
            isEditMode={true} 
            paymentId={id}
            initialData={payment} 
            onCancel={() => setIsEditing(false)}
            onSuccess={() => { setIsEditing(false); fetchData(); }} 
          />
        </div>
      ) : (
      <Row gutter={24}>
        <Col span={16}>
          <CollapsibleCard 
            title="Thông tin chung" 
            icon={<FileTextOutlined />}
            className="mb-6"
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tiêu đề / Lý do</span>
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                  {payment?.Title || payment?.TransactionNode?.Title || 'N/A'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Người đề nghị</span>
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                    {payment?.Requester?.EmployeeName || 'N/A'}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Cây phê duyệt</span>
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                    {payment?.TransactionNode?.ApprovalTree?.TreeName || 'N/A'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Kỳ ngân sách</span>
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                    {payment?.BudgetPeriod?.BudgetPeriodName || (payment?.BudgetPeriod?.Period?.PeriodName ? `${payment.BudgetPeriod.Period.PeriodName} - ${payment.BudgetPeriod.Budget?.BudgetName || ''}` : payment?.BudgetPeriod?.Budget?.BudgetName) || 'Không có'}
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Kế toán thanh toán</span>
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                    {payment?.Accountant?.EmployeeName || 'N/A'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Loại chứng từ</span>
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                    {payment?.TransactionNode?.TransactionType?.TransactionTypeName || 'N/A'}
                  </div>
                </div>
                {payment?.PaymentProfile && (
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Hồ sơ Hợp đồng</span>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                      {payment.PaymentProfile.ContractNo ? `HĐ: ${payment.PaymentProfile.ContractNo}` : ''} {payment.PaymentProfile.SupplierName ? `(${payment.PaymentProfile.SupplierName})` : ''}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-150">
                <div className="flex flex-wrap items-baseline gap-x-8 gap-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-gray-700">Tổng tiền:</span>
                    <span className="text-xl font-bold text-gray-800 tabular-nums">
                      {formatCurrency(Number(payment?.TotalAmount || 0))}
                    </span>
                  </div>
                  {Number(payment?.AccountantTotalAmount || 0) > 0 && Boolean(payment?.Details?.some((d: any) => Number(d.AccountantAmount) > 0)) && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold text-gray-700">Kế toán duyệt:</span>
                      <span className="text-xl font-bold text-blue-600 tabular-nums">
                        {formatCurrency(Number(payment?.AccountantTotalAmount || 0))}
                      </span>
                    </div>
                  )}
                  {payment?.AdvanceClearingTransaction && (
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-semibold text-gray-700">Cấn trừ tạm ứng:</span>
                      <span className="text-xl font-bold text-purple-600 tabular-nums">
                        {formatCurrency(Number(payment?.AdvanceClearingTransaction?.TotalAmount || 0))}
                      </span>
                    </div>
                  )}
                </div>
                {Number(payment?.TotalAmount || 0) > 0 && (
                  <div className="text-xs text-gray-500 italic mt-1">
                    (Bằng chữ: {numberToWords(Number(payment?.TotalAmount || 0))} đồng)
                  </div>
                )}
              </div>
            </div>
          </CollapsibleCard>

            <CollapsibleCard 
              title="Chi tiết khoản mục chi phí" 
              icon={<AppstoreOutlined />}
              badgeCount={payment?.Details?.length || 0}
              className="mb-6"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                      <th className="p-3 border-b border-gray-200 font-medium">Danh mục chi phí</th>
                      <th className="p-3 border-b border-gray-200 font-medium">Diễn giải</th>
                      <th className="p-3 border-b border-gray-200 font-medium text-right">Số tiền</th>
                      {payment?.Details?.some((d: any) => Number(d.AccountantAmount) > 0) && (
                        <th className="p-3 border-b border-gray-200 font-medium text-right">Kế toán ghi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150 text-sm">
                    {payment?.Details?.map((d: any, idx: number) => (
                      <tr key={idx} className="hover:bg-gray-50/50">
                        <td className="p-3 text-gray-700">{d.Expense?.ExpenseName || 'N/A'}</td>
                        <td className="p-3 text-gray-600">{d.Description || 'N/A'}</td>
                        <td className="p-3 text-right font-medium text-gray-800 tabular-nums">
                          {formatCurrency(Number(d.EmployeeAmount || 0))}
                        </td>
                        {payment?.Details?.some((detailItem: any) => Number(detailItem.AccountantAmount) > 0) && (
                          <td className="p-3 text-right font-semibold text-blue-600 tabular-nums">
                            {formatCurrency(Number(d.AccountantAmount || 0))}
                          </td>
                        )}
                      </tr>
                    ))}
                    {(!payment?.Details || payment.Details.length === 0) && (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-gray-400">Chưa có chi tiết</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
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

        <Col span={8}>
          <TransactionProgressCard
            transactionNode={payment?.TransactionNode}
            history={history}
            status={statusName}
            employees={employees}
            isFinal={payment?.TransactionNode?.WorkflowStatusNode?.PropertiesJSON?.stopTimer === true || payment?.TransactionNode?.WorkflowStatusNode?.PropertiesJSON?.stopTimer === 'true'}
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
      )}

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
          RequesterID: 'Người đề nghị',
          AccountantID: 'Kế toán thanh toán',
          BudgetPeriodID: 'Kỳ ngân sách',
          ApprovalTreeID: 'Cây phê duyệt',
          TotalAmount: 'Tổng tiền',
          AccountantTotalAmount: 'Kế toán duyệt',
          AdvanceClearingTransaction: 'Thanh toán cấn trừ tạm ứng',
          RequestID: 'Tờ trình tham chiếu',
        }}
      />
    </div>
  );
}
