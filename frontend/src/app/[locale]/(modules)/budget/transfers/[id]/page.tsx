'use client';

import React, { useEffect, useState } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Select from 'antd/es/select';
import message from 'antd/es/message';
import Space from 'antd/es/space';
import InputNumber from 'antd/es/input-number';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Tag from 'antd/es/tag';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { TransactionGraphModal } from '@/components/transaction/TransactionGraphModal';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import { HistoryOutlined } from '@ant-design/icons';

const { Option } = Select;

export default function ViewBudgetTransferPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;


  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isGraphOpen, setIsGraphOpen] = useState(false);
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);

  const [actionLoading, setActionLoading] = useState(false);
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);

  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/periods', fetcher);
  const { data: expenses = [] } = useSWR<any[]>('/expense/items?withDeleted=true', fetcher);
  const { data: transferData, isLoading: loading, mutate: fetchLookupsAndData } = useSWR<any>(
    id ? `/v1/budgets/transfers/${id}` : null, 
    fetcher
  );

  const txNode = transferData?.transactionNode;
  const status = txNode?.StatusCode || 'N/A';

  useEffect(() => {
    if (txNode) {
      setTransactionNodeId(txNode.id);
    }
  }, [txNode]);

  useEffect(() => {
    fetchEmployees();
    fetchApprovalTrees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/org/employees', { params: { active: true } });
      setEmployees(res.data.items || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchApprovalTrees = async () => {
    try {
      const res = await api.get('/approval/trees', { params: { active: true, isTemplate: false } });
      setApprovalTrees(res.data?.data || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (transferData) {
      form.setFieldsValue(transferData);
    }
  }, [transferData, form]);

  const fetchTransitions = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (txNode?.id) {
      fetchTransitions(txNode.id);
    }
  }, [txNode?.id]);

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/transactions/${transactionNodeId}/transition`, { transitionId, payload: {} });
      message.success('Chuyển trạng thái thành công');
      await fetchLookupsAndData();
      if (transactionNodeId) {
        await fetchTransitions(transactionNodeId);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi chuyển trạng thái');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="p-6">Đang tải dữ liệu...</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">
          Chi tiết: {txNode?.TransactionSEQ || ''}{' '}
          {status === 'APPROVED' && <Tag color="green">APPROVED</Tag>}
          {status === 'DRAFT' && <Tag color="default">DRAFT</Tag>}
          {status === 'PENDING' && <Tag color="blue">PENDING</Tag>}
          {status === 'REJECTED' && <Tag color="red">REJECTED</Tag>}
          {status === 'N/A' && <Tag color="default">N/A</Tag>}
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
            <Space>
              <Button icon={<HistoryOutlined />} onClick={() => setIsChangeLogOpen(true)}>
                Nhật ký
              </Button>
              <Button onClick={() => setIsWfOpen(true)}>Sơ đồ Quy trình</Button>
              <Button onClick={() => setIsGraphOpen(true)}>DAG Giao dịch</Button>
            </Space>
          )}
          <Button onClick={() => router.push('/budget/transfers')}>Quay lại</Button>
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form form={form} layout="vertical" disabled={true}>
        <Card title="Thông tin chung" className="mb-6 shadow-sm">
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item name="Title" label="Tiêu đề / Lý do điều chuyển">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Cây phê duyệt">
                <Input value={approvalTrees.find(t => (t.id || t.id) === txNode?.ApprovalTreeID)?.TreeName || 'N/A'} disabled />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="SourceBudgetPeriodID" label="Quỹ nguồn (Từ Quỹ)">
                <Select>
                  {periods.map(p => <Option key={p.id} value={p.id}>{p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Người đề nghị">
                <Input value={employees.find(e => (e.id || e.id) === txNode?.CreatedBy)?.EmployeeName || txNode?.CreatedBy || 'N/A'} disabled />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="DestinationBudgetPeriodID" label="Quỹ đích (Đến Quỹ)">
                <Select>
                  {periods.map(p => <Option key={p.id} value={p.id}>{p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item label="Tổng tiền">
                <div className="text-xl font-bold text-blue-600">
                  {Number(transferData?.details?.reduce((sum: number, item: any) => sum + (Number(item?.Amount) || 0), 0) || 0).toLocaleString()} VNĐ
                </div>
                {transferData?.TotalAmountText && (
                  <div className="text-sm italic text-gray-500 mt-1">
                    (Bằng chữ: {transferData.TotalAmountText} đồng)
                  </div>
                )}
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Chi tiết luồng tiền (Detail Lines)" className="shadow-sm">
          {transferData?.details?.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-gray-700">
                    <th className="p-3 border-b text-center w-12">#</th>
                    <th className="p-3 border-b">Chi phí Nguồn</th>
                    <th className="p-3 border-b">Chi phí Đích</th>
                    <th className="p-3 border-b text-right">Số tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {transferData?.details?.map((d: any, idx: number) => {
                    const srcExp = expenses.find(e => (e.id || e.id) === d.SourceExpenseID);
                    const dstExp = expenses.find(e => (e.id || e.id) === d.DestinationExpenseID);
                    return (
                      <tr key={idx} className="border-b hover:bg-gray-50">
                        <td className="p-3 text-center text-gray-500">{idx + 1}</td>
                        <td className="p-3">{srcExp?.ExpenseName || srcExp?.ItemName || d.SourceExpenseID || 'N/A'}</td>
                        <td className="p-3">{dstExp?.ExpenseName || dstExp?.ItemName || d.DestinationExpenseID || 'N/A'}</td>
                        <td className="p-3 text-right font-medium tabular-nums">
                          {Number(d.Amount || 0).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-50 font-semibold">
                    <td colSpan={3} className="p-3 text-right">Tổng cộng:</td>
                    <td className="p-3 text-right text-blue-600 tabular-nums">
                      {transferData?.details?.reduce((sum: number, item: any) => sum + (Number(item?.Amount) || 0), 0).toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-400">Chưa có chi tiết điều chuyển</div>
          )}
        </Card>
          </Form>
        </Col>
        <Col span={8}>
          {transactionNodeId && (
            <TransactionProgressCard transactionNode={txNode} status={status} />
          )}
        </Col>
      </Row>

      {transactionNodeId && (
        <TransactionGraphModal
          transactionId={transactionNodeId}
          open={isGraphOpen}
          onCancel={() => setIsGraphOpen(false)}
        />
      )}
      {transactionNodeId && (
        <WorkflowProcessModal
          transactionId={transactionNodeId}
          open={isWfOpen}
          onCancel={() => setIsWfOpen(false)}
        />
      )}
      {transactionNodeId && (
        <ChangeLogDrawer
          transactionId={transactionNodeId}
          isOpen={isChangeLogOpen}
          onClose={() => setIsChangeLogOpen(false)}
        />
      )}
    </div>
  );
}
