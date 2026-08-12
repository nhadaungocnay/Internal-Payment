'use client';

import React, { useEffect, useState } from 'react';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import message from 'antd/es/message';
import Space from 'antd/es/space';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Tag from 'antd/es/tag';
import Timeline from 'antd/es/timeline';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';

export default function PaymentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [payment, setPayment] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const { formatDateTime } = useSystemFormatter();

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  async function fetchData() {
    setLoading(true);
    try {
      const dataRes = await api.get(`/v1/advance-payment/payments/${id}`);
      const pmData = dataRes.data;
      setPayment(pmData);
      
      const txNode = pmData.TransactionNode;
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
      message.error('Lỗi khi tải chi tiết phiếu thanh toán');
    } finally {
      setLoading(false);
    }
  }

  async function fetchTransitions(txId: string) {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(res.data);
    } catch (e) {
      console.error(e);
    }
  }

  async function fetchHistory(txId: string) {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(res.data);
    } catch (e) {
      console.error(e);
    }
  }

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/advance-payment/payments/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
      message.success('Thực hiện hành động thành công');
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi thực hiện hành động');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="p-6">Đang tải dữ liệu...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          Chi tiết Phiếu Thanh Toán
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
          <Button onClick={() => router.push('/advance-payment/payment')}>Quay lại</Button>
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <div className="flex flex-col gap-6">
            <Card
              title="Thông tin chung"
              size="small"
              styles={{ header: { background: '#FAFAFA', fontWeight: 600 } }}
              className="shadow-sm"
            >
              {/* Row 1: Title full width */}
              <div className="mb-4">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                  * Tiêu đề / Lý do
                </span>
                <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 min-h-[38px] text-sm flex items-center text-gray-900">
                  {payment?.Title || 'N/A'}
                </div>
              </div>
              
              {/* Row 2: Approval Tree | Budget Period */}
              <Row gutter={16} className="mb-4">
                <Col span={12}>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Cây phê duyệt</span>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 min-h-[38px] text-sm flex items-center text-gray-900">
                    {payment?.TransactionNode?.ApprovalTree?.TreeName || '—'}
                  </div>
                </Col>
                <Col span={12}>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Kỳ ngân sách</span>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 min-h-[38px] text-sm flex items-center text-gray-900">
                    {payment?.BudgetPeriod?.BudgetPeriodName || (payment?.BudgetPeriod?.Period?.PeriodName ? `${payment.BudgetPeriod.Period.PeriodName} - ${payment.BudgetPeriod.Budget?.BudgetName || ''}` : payment?.BudgetPeriod?.Budget?.BudgetName) || 'Không có'}
                  </div>
                </Col>
              </Row>
              
              {/* Row 3: Requester | Accountant */}
              <Row gutter={16} className="mb-4">
                <Col span={12}>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Người đề nghị</span>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 min-h-[38px] text-sm flex items-center text-gray-900">
                    {payment?.Requester?.EmployeeName || '—'}
                  </div>
                </Col>
                <Col span={12}>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Kế toán thanh toán</span>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 min-h-[38px] text-sm flex items-center text-gray-900">
                    {payment?.Accountant?.EmployeeName || '—'}
                  </div>
                </Col>
              </Row>
              
              {/* Row 4: Transaction Type | Request Reference */}
              <Row gutter={16} className="mb-4">
                <Col span={12}>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Loại chứng từ</span>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 min-h-[38px] text-sm flex items-center text-gray-900">
                    {payment?.TransactionNode?.TransactionType?.TransactionTypeName || '—'}
                  </div>
                </Col>
                <Col span={12}>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Tờ trình tham chiếu</span>
                  <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded px-3 py-2 min-h-[38px] text-sm flex items-center text-gray-900">
                    {payment?.Request ? `${payment.Request.TransactionNode?.TransactionSEQ} - ${payment.Request.Title}` : '—'}
                  </div>
                </Col>
              </Row>

              {/* Row 5: Totals */}
              <div className="mt-6 pt-6 border-t border-[#E5E7EB] grid grid-cols-3 gap-6">
                <div>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Tổng đề nghị (NV)</span>
                  <span className="text-xl font-bold text-gray-700 tabular-nums block">
                    {Number(payment?.TotalAmount || 0).toLocaleString('vi-VN')} VNĐ
                  </span>
                </div>
                
                <div>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Tổng Kế toán duyệt</span>
                  <span className="text-xl font-bold text-blue-600 tabular-nums block" style={{ color: 'var(--color-primary, #2563eb)' }}>
                    {Number(payment?.AccountantTotalAmount || 0).toLocaleString('vi-VN')} VNĐ
                  </span>
                </div>
                
                <div>
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">Đã cấn trừ tạm ứng</span>
                  <span className="text-xl font-bold text-purple-600 block">
                    {payment?.AdvanceClearingTransaction ? 'CÓ' : 'KHÔNG'}
                  </span>
                </div>
              </div>
            </Card>

            <Card
              title="Chi tiết khoản mục chi phí"
              size="small"
              styles={{
                header: { background: '#FAFAFA', fontWeight: 600 },
                body: { padding: 0 }
              }}
              className="shadow-sm"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                      <th className="p-3 border-b border-gray-200 font-medium">Danh mục chi phí</th>
                      <th className="p-3 border-b border-gray-200 font-medium">Diễn giải</th>
                      <th className="p-3 border-b border-[#E5E7EB] font-medium text-right">Mức đề nghị (VNĐ)</th>
                      <th className="p-3 border-b border-[#E5E7EB] font-medium text-right">Kế toán duyệt (VNĐ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-150 text-sm">
                    {payment?.Details?.map((d: any, idx: number) => (
                      <tr key={idx} className="hover:bg-gray-50/50">
                        <td className="p-3 text-gray-700">{d.Expense?.ExpenseName || 'N/A'}</td>
                        <td className="p-3 text-gray-600">{d.Description || 'N/A'}</td>
                        <td className="p-3 text-right text-gray-500 tabular-nums">
                          {Number(d.EmployeeAmount || 0).toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-semibold text-blue-600 tabular-nums">
                          {Number(d.AccountantAmount || 0).toLocaleString()}
                        </td>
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
            </Card>
          </div>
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
                    {h.Comment && <p className="text-sm italic mt-1 text-gray-600">&ldquo;{h.Comment}&rdquo;</p>}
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
