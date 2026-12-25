'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useEffect, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Button from 'antd/es/button';
import Card from 'antd/es/card';
import { message } from '@/lib/feedback';
import Space from 'antd/es/space';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Tag from 'antd/es/tag';
import Skeleton from 'antd/es/skeleton';
import Modal from 'antd/es/modal';
import Select from 'antd/es/select';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { FileTextOutlined, HistoryOutlined, MessageOutlined, PaperClipOutlined, EyeOutlined } from '@ant-design/icons';
import { AttachmentManager } from '@/components/shared/AttachmentManager';
import { CommentBox } from '@/components/shared/CommentBox';
import { numberToWords } from '@/utils/numberToWords';
import dayjs from 'dayjs';

export default function AdvanceDetailPage() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [advance, setAdvance] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [history, setHistory] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [employees, setEmployees] = useState<any[]>([]);
  const [watcherCount, setWatcherCount] = useState<number>(0);
  
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);
  const { formatDateTime } = useSystemFormatter();
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundForm] = Form.useForm();
  const [refundLoading, setRefundLoading] = useState(false);

  const [form] = Form.useForm();
  const [isEditing, setIsEditing] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);

  const fetchBudgetPeriods = async (treeId: string) => {
    try {
      const res = await api.get(`/v1/budgets/periods?active=true&approvalTreeId=${treeId}`);
      setBudgetPeriods(res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/org/employees', { params: { active: true } });
      setEmployees(res.data.items || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTransitions = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const dataRes = await api.get(`/v1/advance/${id}`);
      const advData = dataRes.data;
      setAdvance(advData);
      
      const txNode = advData.TransactionNode;
      if (txNode) {
        setStatus(txNode.StatusCode);
        setTransactionNodeId(txNode.id);
        fetchTransitions(txNode.id);
        fetchHistory(txNode.id);
        if (txNode.ApprovalTree?.id || txNode.ApprovalTreeID) {
          fetchBudgetPeriods(txNode.ApprovalTree?.id || txNode.ApprovalTreeID);
        }
      } else {
        setStatus('N/A');
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải chi tiết phiếu tạm ứng');
    } finally {
      setLoading(false);
    }
  };

  const onSave = async () => {
    try {
      const values = await form.validateFields();
      setActionLoading(true);
      await api.put(`/v1/advance/${id}`, values);
      message.success('Đã lưu thay đổi Tạm ứng');
      setIsEditing(false);
      fetchData();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || 'Có lỗi khi lưu thay đổi');
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    if (!loading && advance) {
      form.setFieldsValue({
        ...advance,
        ExpectedClearingDate: advance.ExpectedClearingDate ? dayjs(advance.ExpectedClearingDate).format('YYYY-MM-DD') : undefined
      });
    }
  }, [loading, advance, form]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleRefundSubmit = async (values: any) => {
    setRefundLoading(true);
    try {
      await api.post(`/v1/advance-refund`, {
        AdvanceID: id,
        Amount: Number(values.amount),
        Method: values.method,
        Reason: values.reason,
      });
      message.success('Thu hồi tạm ứng thành công');
      setIsRefundModalOpen(false);
      refundForm.resetFields();
      fetchData();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (e: any) {
      message.error(e.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setRefundLoading(false);
    }
  };

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/advance/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
      message.success('Chuyển trạng thái thành công!');
      fetchData();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi thực hiện hành động');
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchData();
      fetchEmployees();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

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

  const combinedHistory = [
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...(advance?.AdvancePayments || []).map((ap: any) => ({
      key: `ap-${ap.id}`,
      type: 'PAYMENT',
      date: ap.CreatedAt,
      amount: Number(ap.ClearingAmount),
      description: `Cấn trừ qua chứng từ thanh toán ${ap.Payment?.TransactionNode?.TransactionSEQ || ''}`,
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...(advance?.AdvanceRefunds || []).map((ar: any) => ({
      key: `ar-${ar.id}`,
      type: 'REFUND',
      date: ar.RefundDate || ar.CreatedAt,
      amount: Number(ar.Amount),
      description: `Thu hồi tiền mặt/cấn trừ [${ar.Method || 'CASH'}]: ${ar.Reason || 'Hoàn trả tiền tạm ứng thừa'}`,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">
          Chi tiết: <span className="text-blue-600 font-bold">{advance?.TransactionNode?.TransactionSEQ || 'Phiếu Tạm ứng'}</span>
        </h1>
        <Space>
          {(advance?.StatusPropertiesJSON?.editable === true || advance?.StatusPropertiesJSON?.editable === 'true') && !isEditing && (
            <Button type="default" onClick={() => setIsEditing(true)}>Sửa</Button>
          )}
          {isEditing && (
            <>
              <Button onClick={() => { setIsEditing(false); form.setFieldsValue(advance); }}>Hủy</Button>
              <Button type="primary" loading={actionLoading} onClick={onSave}>Lưu</Button>
            </>
          )}
          {!isEditing && availableTransitions.map(t => (
            <Button 
              key={t.id} 
              type="primary" 
              loading={actionLoading}
              onClick={() => handleTransition(t.id)}
            >
              {t.TransitionName}
            </Button>
          ))}
          {!isEditing && transactionNodeId && (
            <>
              <Button onClick={() => setIsWfOpen(true)}>Sơ đồ Quy trình</Button>
              <Button type="default" className="border-purple-500 text-purple-600 font-medium" onClick={() => setIsChangeLogOpen(true)}>Nhật ký thay đổi</Button>
            </>
          )}
          {!isEditing && Number(advance?.RemainingClearingAmount) > 0 && status === 'APPROVED' && (
            <Button danger onClick={() => setIsRefundModalOpen(true)}>Thu hồi tiền thừa</Button>
          )}
          {!isEditing && (
            <Button onClick={() => router.push('/advance')}>Quay lại</Button>
          )}
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form form={form} layout="vertical" disabled={!isEditing}>
            <CollapsibleCard 
              title="Thông tin chung" 
              icon={<FileTextOutlined />}
              className="mb-6"
            >
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tiêu đề / Lý do</span>
                  {isEditing ? (
                    <Form.Item name="Title" rules={[{ required: true, message: 'Nhập tiêu đề / lý do' }]} className="mb-0">
                      <Input />
                    </Form.Item>
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                      {advance?.Title || ''}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Người đề nghị</span>
                    {isEditing ? (
                      <Form.Item name="RequesterID" rules={[{ required: true }]} className="mb-0">
                        <Select showSearch optionFilterProp="label" placeholder="Chọn người đề nghị">
                          {employees.map(e => (
                            <Select.Option key={e.id} value={e.id} label={e.EmployeeName || e.Name}>
                              {e.EmployeeName || e.Name}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                        {advance?.Requester?.EmployeeName || advance?.TransactionNode?.CreatedBy?.FullName || 'N/A'}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Cây phê duyệt</span>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                      {advance?.TransactionNode?.ApprovalTree?.TreeName || 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Kỳ ngân sách</span>
                    {isEditing ? (
                      <Form.Item name="BudgetPeriodID" rules={[{ required: true }]} className="mb-0">
                        <Select showSearch optionFilterProp="label" placeholder="Chọn Kỳ ngân sách">
                          {budgetPeriods.map(p => (
                            <Select.Option key={p.id} value={p.id} label={p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}>
                              {p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                        {advance?.BudgetPeriod?.BudgetPeriodName || (advance?.BudgetPeriod?.Period?.PeriodName ? `${advance.BudgetPeriod.Period.PeriodName} - ${advance.BudgetPeriod.Budget?.BudgetName || ''}` : advance?.BudgetPeriod?.Budget?.BudgetName) || 'Không có'}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Kế toán</span>
                    {isEditing ? (
                      <Form.Item name="AccountantID" rules={[{ required: true }]} className="mb-0">
                        <Select showSearch optionFilterProp="label" placeholder="Chọn kế toán">
                          {employees.map(e => (
                            <Select.Option key={e.id} value={e.id} label={e.EmployeeName || e.Name}>
                              {e.EmployeeName || e.Name}
                            </Select.Option>
                          ))}
                        </Select>
                      </Form.Item>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                        {advance?.Accountant?.EmployeeName || 'N/A'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Ngày hoàn ứng</span>
                    {isEditing ? (
                      <Form.Item name="ExpectedClearingDate" rules={[{ required: true }]} className="mb-0">
                        <Input type="date" />
                      </Form.Item>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[38px] flex items-center">
                        {advance?.ExpectedClearingDate ? dayjs(advance.ExpectedClearingDate).format('DD/MM/YYYY') : 'N/A'}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Diễn giải</span>
                  {isEditing ? (
                    <Form.Item name="Description" className="mb-0">
                      <Input.TextArea rows={3} />
                    </Form.Item>
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-sm text-gray-900 min-h-[60px] flex items-start whitespace-pre-wrap">
                      {advance?.Description || 'Không có'}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tổng Tạm ứng</span>
                    {isEditing ? (
                      <Form.Item name="AdvanceAmount" rules={[{ required: true }]} className="mb-0">
                        <Input type="number" />
                      </Form.Item>
                    ) : (
                      <div>
                        <div className="text-2xl font-bold text-blue-600 tabular-nums">
                          {formatCurrency(Number(advance?.AdvanceAmount || 0))}
                        </div>
                        {Number(advance?.AdvanceAmount || 0) > 0 && (
                          <div className="text-xs text-gray-500 italic mt-1">
                            (Bằng chữ: {numberToWords(Number(advance?.AdvanceAmount || 0))} đồng)
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Dư nợ hiện tại</span>
                    <div className={`text-2xl font-bold tabular-nums ${advance?.RemainingClearingAmount > 0 ? 'text-red-500' : 'text-green-500'}`}>
                      {formatCurrency(Number(advance?.RemainingClearingAmount || 0))}
                    </div>
                  </div>
                </div>
              </div>
            </CollapsibleCard>
          </Form>

          <CollapsibleCard 
            title="Lịch sử cấn trừ & hoàn ứng" 
            icon={<HistoryOutlined />}
            badgeCount={combinedHistory?.length || 0}
            className="mb-6"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                    <th className="p-3 border-b border-gray-200 font-medium">Thời gian</th>
                    <th className="p-3 border-b border-gray-200 font-medium">Loại giao dịch</th>
                    <th className="p-3 border-b border-gray-200 font-medium">Diễn giải</th>
                    <th className="p-3 border-b border-gray-200 font-medium text-right w-48">Số tiền (VNĐ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-150">
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  {combinedHistory.map((item: any) => (
                    <tr key={item.key} className="hover:bg-gray-50/50 text-sm">
                      <td className="p-3 text-gray-500">{formatDateTime(item.date)}</td>
                      <td className="p-3">
                        {item.type === 'PAYMENT' ? (
                          <Tag color="blue">Cấn trừ (Payment)</Tag>
                        ) : (
                          <Tag color="orange">Thu hồi (Refund)</Tag>
                        )}
                      </td>
                      <td className="p-3 text-gray-700">{item.description}</td>
                      <td className="p-3 text-right font-semibold text-red-600 tabular-nums">
                        -{formatCurrency(Number(item.amount) || 0)}
                      </td>
                    </tr>
                  ))}
                  {combinedHistory.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-gray-400">Chưa có lịch sử cấn trừ/hoàn ứng</td>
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
            transactionNode={advance?.TransactionNode} 
            history={history} 
            status={advance?.TransactionNode?.Status?.StatusName || status} 
            employees={employees}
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

      <Modal
        title="Thu hồi tiền tạm ứng thừa"
        open={isRefundModalOpen}
        onCancel={() => setIsRefundModalOpen(false)}
        onOk={() => refundForm.submit()}
        confirmLoading={refundLoading}
      >
        <Form form={refundForm} layout="vertical" onFinish={handleRefundSubmit}>
          <Form.Item name="amount" label="Số tiền thu hồi" rules={[{ required: true, message: 'Vui lòng nhập số tiền' }]}>
            <Input type="number" min={1} max={Number(advance?.RemainingClearingAmount || 0)} />
          </Form.Item>
          <Form.Item name="method" label="Phương thức thu hồi" rules={[{ required: true }]}>
            <Select>
              <Select.Option value="CASH">Tiền mặt</Select.Option>
              <Select.Option value="BANK">Chuyển khoản</Select.Option>
              <Select.Option value="SALARY_DEDUCTION">Cấn trừ lương</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="reason" label="Lý do">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <WorkflowProcessModal
        open={isWfOpen}
        onCancel={() => setIsWfOpen(false)}
        transactionId={transactionNodeId}
      />
      <ChangeLogDrawer
        isOpen={isChangeLogOpen}
        onClose={() => setIsChangeLogOpen(false)}
        transactionId={transactionNodeId}
        currentStatusName={history.length > 0 ? (history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName) : status}
        fieldLabels={{
          Title: 'Tiêu đề / Lý do',
          Description: 'Diễn giải',
          AdvanceAmount: 'Số tiền tạm ứng',
          ExpectedClearingDate: 'Ngày hoàn ứng',
          AccountantID: 'Kế toán',
          RequesterID: 'Người đề nghị',
          BudgetPeriodID: 'Kỳ ngân sách',
        }}
      />
    </div>
  );
}
