'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, Card, Button, Select, message, Space, InputNumber, Row, Col, Tag, Timeline } from 'antd';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import dayjs from 'dayjs';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';

export default function RequestDetailPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [request, setRequest] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);

  useEffect(() => {
    if (id) {
      fetchData();
    }
    fetchEmployees();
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
      const dataRes = await api.get(`/v1/requests/${id}`);
      const reqData = dataRes.data.data || dataRes.data;
      setRequest(reqData);
      form.setFieldsValue(reqData);
      
      const txNode = reqData.TransactionNode;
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
      message.error('Lỗi khi tải chi tiết tờ trình');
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
      await api.post(`/v1/requests/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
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
          Chi tiết Tờ trình Mua sắm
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
          <Button onClick={() => router.push('/request')}>Quay lại</Button>
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form form={form} layout="vertical" disabled={true}>
            <Card title="Thông tin chung" className="mb-6 shadow-sm">
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item name="Title" label="Tiêu đề / Lý do">
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Tổng tiền">
                    <div className="text-xl font-bold text-blue-600">
                      {Number(request?.TotalAmount || 0).toLocaleString()} VNĐ
                    </div>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Quỹ ngân sách">
                    <Input value={request?.BudgetPeriod ? `${request.BudgetPeriod.Budget?.BudgetName || 'Ngân sách'} - ${request.BudgetPeriod.BudgetPeriodName || ''}` : 'N/A'} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Người đề nghị">
                    <Input value={employees.find(e => (e.id || e.id) === request?.RequesterID)?.EmployeeName || request?.RequesterID || 'N/A'} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="Người mua hàng">
                    <Input value={employees.find(e => (e.id || e.id) === request?.BuyerID)?.EmployeeName || request?.BuyerID || 'N/A'} disabled />
                  </Form.Item>
                </Col>
                {request?.TransactionNode?.CurrentApproverID && (
                  <Col span={12}>
                    <Form.Item label="Đang chờ duyệt bởi">
                      <Input 
                        value={employees.find(e => (e.id || e.id) === request.TransactionNode.CurrentApproverID)?.EmployeeName || request.TransactionNode.CurrentApproverID} 
                        disabled 
                        className="font-semibold text-blue-600 bg-blue-50"
                      />
                    </Form.Item>
                  </Col>
                )}
              </Row>
            </Card>

            <Card title="Chi tiết Hàng hóa / Dịch vụ" className="shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-700">
                      <th className="p-3 border-b text-center w-12">#</th>
                      <th className="p-3 border-b">Sản phẩm</th>
                      <th className="p-3 border-b">Hạng mục chi phí</th>
                      <th className="p-3 border-b min-w-[150px]">Diễn giải</th>
                      <th className="p-3 border-b">ĐVT</th>
                      <th className="p-3 border-b text-right">Đơn giá</th>
                      <th className="p-3 border-b text-right">SL</th>
                      <th className="p-3 border-b text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {request?.Details?.map((d: any, idx: number) => (
                      <tr key={idx} className="border-b">
                        <td className="p-3 text-center">{d.SEQ || (idx + 1)}</td>
                        <td className="p-3">{d.Product?.ProductName || 'N/A'}</td>
                        <td className="p-3">{d.Expense?.ExpenseName || 'N/A'}</td>
                        <td className="p-3 text-gray-600 italic">{d.Description || ''}</td>
                        <td className="p-3">{d.Unit?.UnitName || 'N/A'}</td>
                        <td className="p-3 text-right">{Number(d.Price || 0).toLocaleString()}</td>
                        <td className="p-3 text-right">{Number(d.Quantity || 0).toLocaleString()}</td>
                        <td className="p-3 text-right font-medium text-blue-600">
                          {Number(d.Amount || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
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
                    <p className="text-xs text-gray-500 mb-1">{dayjs(h.ActionDate).format('DD/MM/YYYY HH:mm:ss')}</p>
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
