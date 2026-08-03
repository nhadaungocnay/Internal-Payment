'use client';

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
import Modal from 'antd/es/modal';
import Select from 'antd/es/select';
import Timeline from 'antd/es/timeline';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import { numberToWords } from '@/utils/numberToWords';
import dayjs from 'dayjs';

export default function AdvanceDetailPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [advance, setAdvance] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const { formatDateTime } = useSystemFormatter();
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundForm] = Form.useForm();
  const [refundLoading, setRefundLoading] = useState(false);

  const handleRefundSubmit = async (values: any) => {
    setRefundLoading(true);
    try {
      await api.post(`/v1/advance-payment/advances/${id}/refund`, values);
      message.success('Thu hồi tạm ứng thành công');
      setIsRefundModalOpen(false);
      refundForm.resetFields();
      fetchData();
    } catch (e: any) {
      message.error(e.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setRefundLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const dataRes = await api.get(`/v1/advance-payment/advances/${id}`);
      const advData = dataRes.data;
      setAdvance(advData);
      form.setFieldsValue(advData);
      
      const txNode = advData.TransactionNode;
      if (txNode) {
        setStatus(txNode.StatusCode);
        setTransactionNodeId(txNode.id);
        fetchTransitions(txNode.id);
        fetchHistory(txNode.id);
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

  const fetchTransitions = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/advance-payment/advances/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
      message.success('Thực hiện hành động thành công');
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi thực hiện hành động');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="p-6">Đang tải dữ liệu...</div>;

  const combinedHistory = [
    ...(advance?.AdvancePayments || []).map((ap: any) => ({
      key: `ap-${ap.id}`,
      type: 'PAYMENT',
      date: ap.CreatedAt,
      amount: Number(ap.ClearingAmount),
      description: `Cấn trừ qua chứng từ thanh toán ${ap.Payment?.TransactionNode?.TransactionSEQ || ''}`,
    })),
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
        <h1 className="text-2xl font-bold flex items-center gap-3">
          Chi tiết Phiếu Tạm ứng
          {status === 'APPROVED' && <Tag color="green">APPROVED</Tag>}
          {status === 'DRAFT' && <Tag color="default">DRAFT</Tag>}
          {status === 'PENDING' && <Tag color="blue">PENDING</Tag>}
          {status === 'REJECTED' && <Tag color="red">REJECTED</Tag>}
          {status !== 'N/A' && !['APPROVED', 'DRAFT', 'PENDING', 'REJECTED'].includes(status) && <Tag color="purple">{status}</Tag>}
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
          {Number(advance?.RemainingClearingAmount) > 0 && status === 'APPROVED' && (
            <Button danger onClick={() => setIsRefundModalOpen(true)}>Thu hồi tiền thừa</Button>
          )}
          <Button onClick={() => router.push('/advance-payment/advance')}>Quay lại</Button>
        </Space>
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
    </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form form={form} layout="vertical" disabled={true}>
            <Card title="Thông tin chung" className="mb-6 shadow-sm">
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item label="Tiêu đề / Lý do">
                    <Input value={advance?.Title || ''} readOnly className="bg-gray-50" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Loại Tạm ứng">
                    <Input value={advance?.TransactionNode?.TransactionType?.TransactionTypeName || 'N/A'} readOnly className="bg-gray-50" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Người đề nghị">
                    <Input value={advance?.TransactionNode?.CreatedBy?.FullName || 'N/A'} readOnly className="bg-gray-50" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Cây phê duyệt">
                    <Input value={advance?.TransactionNode?.ApprovalTree?.TreeName || 'N/A'} readOnly className="bg-gray-50" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Kỳ ngân sách">
                    <Input value={advance?.BudgetPeriod?.PeriodName || 'Không có'} readOnly className="bg-gray-50" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Kế toán">
                    <Input value={advance?.Accountant?.FullName || 'N/A'} readOnly className="bg-gray-50" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Ngày hoàn ứng">
                    <Input value={advance?.ExpectedClearingDate ? dayjs(advance.ExpectedClearingDate).format('DD/MM/YYYY') : 'N/A'} readOnly className="bg-gray-50" />
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item label="Diễn giải">
                    <Input.TextArea 
                      value={advance?.Description || 'Không có'} 
                      readOnly
                      className="bg-gray-50"
                      rows={2}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Tổng Tạm ứng">
                    <div className="text-xl font-bold text-blue-600">
                      {Number(advance?.AdvanceAmount || 0).toLocaleString()} VNĐ
                    </div>
                    {Number(advance?.AdvanceAmount || 0) > 0 && (
                      <div className="italic text-gray-500 mt-1">
                        Bằng chữ: {numberToWords(Number(advance?.AdvanceAmount || 0))}
                      </div>
                    )}
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Dư nợ hiện tại">
                    <div className={`text-xl font-bold ${advance?.RemainingClearingAmount > 0 ? 'text-red-500' : 'text-green-500'}`}>
                      {Number(advance?.RemainingClearingAmount || 0).toLocaleString()} VNĐ
                    </div>
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            <Card title="Lịch sử cấn trừ & hoàn ứng" className="shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-700">
                      <th className="p-3 border-b">Thời gian</th>
                      <th className="p-3 border-b">Loại giao dịch</th>
                      <th className="p-3 border-b">Diễn giải</th>
                      <th className="p-3 border-b text-right w-48">Số tiền (VNĐ)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {combinedHistory.map((item: any) => (
                      <tr key={item.key} className="border-b">
                        <td className="p-3 text-sm text-gray-500">{formatDateTime(item.date)}</td>
                        <td className="p-3">
                          {item.type === 'PAYMENT' ? (
                            <Tag color="blue">Cấn trừ (Payment)</Tag>
                          ) : (
                            <Tag color="orange">Thu hồi (Refund)</Tag>
                          )}
                        </td>
                        <td className="p-3 text-sm">{item.description}</td>
                        <td className="p-3 text-right font-medium text-red-500">
                          -{item.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    {combinedHistory.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-3 text-center text-gray-500">Chưa có lịch sử cấn trừ/hoàn ứng</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </Form>
        </Col>
        
        <Col span={8}>
          <Card title="Tiến trình phê duyệt" className="shadow-sm sticky top-6">
            <Timeline
              items={history.map(h => ({
                color: h.ActionName?.toLowerCase().includes('reject') ? 'red' : 'green',
                children: (
                  <>
                    <p className="font-semibold mb-1">{h.ActionName}</p>
                    <p className="text-xs text-gray-500 mb-1">{h.ActionDate ? formatDateTime(h.ActionDate) : ''}</p>
                    <p className="text-sm">Bởi: {h.ActionBy}</p>
                    {h.Comment && <p className="text-sm italic mt-1 text-gray-600">"{h.Comment}"</p>}
                    <p className="text-xs mt-1">
                      <Tag color="default">{h.FromStatus?.StatusName || 'Start'}</Tag>
                      {" -> "}
                      <Tag color="blue">{h.ToStatus?.StatusName || 'End'}</Tag>
                    </p>
                  </>
                ),
              }))}
            />
            {history.length === 0 && <p className="text-gray-500 italic">Chưa có lịch sử</p>}
          </Card>
          {transactionNodeId && (
            <div className="mt-4">
              <WatcherWidget transactionId={transactionNodeId} />
            </div>
          )}
        </Col>
      </Row>

      <WorkflowProcessModal
        open={isWfOpen}
        onCancel={() => setIsWfOpen(false)}
        transactionId={transactionNodeId}
      />
    </div>
  );
}
