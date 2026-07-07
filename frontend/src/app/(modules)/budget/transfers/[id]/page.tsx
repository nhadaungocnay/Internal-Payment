'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, Card, Button, Select, message, Space, InputNumber, Row, Col, Tag } from 'antd';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import { TransactionGraphModal } from '@/components/transaction/TransactionGraphModal';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';

const { Option } = Select;

export default function ViewBudgetTransferPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id;
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [periods, setPeriods] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [status, setStatus] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);

  useEffect(() => {
    fetchLookupsAndData();
  }, [id]);

  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isGraphOpen, setIsGraphOpen] = useState(false);
  const [isWfOpen, setIsWfOpen] = useState(false);

  const fetchLookupsAndData = async () => {
    try {
      const [pRes, eRes, dataRes] = await Promise.all([
        api.get('/v1/budgets/periods'),
        api.get('/expense/items?withDeleted=true'),
        api.get(`/v1/budgets/transfers/${id}`)
      ]);
      setPeriods(pRes.data);
      setExpenses(eRes.data);
      form.setFieldsValue(dataRes.data);
      const txNode = dataRes.data.transactionNode;
      if (txNode) {
        setStatus(txNode.StatusCode);
        setTransactionNodeId(txNode.id);
        fetchTransitions(txNode.id);
      } else {
        setStatus('N/A');
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải chi tiết phiếu điều chuyển');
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

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/transactions/${transactionNodeId}/transition`, { transitionId, payload: {} });
      message.success('Chuyển trạng thái thành công');
      fetchLookupsAndData();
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
          Chi tiết Yêu cầu Điều chuyển{' '}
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
              <Button onClick={() => setIsWfOpen(true)}>Sơ đồ Quy trình</Button>
              <Button onClick={() => setIsGraphOpen(true)}>DAG Giao dịch</Button>
            </Space>
          )}
          <Button onClick={() => router.push('/budget/transfers')}>Quay lại</Button>
        </Space>
      </div>

      <Form form={form} layout="vertical" disabled={true}>
        <Card title="Thông tin chung (Header)" className="mb-4">
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item name="Title" label="Tiêu đề / Lý do điều chuyển">
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Tổng tiền (Auto Sum)">
                <Form.Item shouldUpdate={(prev, curr) => prev.details !== curr.details} noStyle>
                  {({ getFieldValue }) => {
                    const details = getFieldValue('details') || [];
                    const total = details.reduce((sum: number, item: any) => sum + (Number(item?.Amount) || 0), 0);
                    return <span className="text-lg font-semibold text-blue-600">{total.toLocaleString()} VNĐ</span>;
                  }}
                </Form.Item>
              </Form.Item>
            </Col>
            <Col span={12}></Col>
            <Col span={12}>
              <Form.Item name="SourceBudgetPeriodID" label="Quỹ nguồn (Từ Quỹ)">
                <Select>
                  {periods.map(p => <Option key={p.id} value={p.id}>{p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="DestinationBudgetPeriodID" label="Quỹ đích (Đến Quỹ)">
                <Select>
                  {periods.map(p => <Option key={p.id} value={p.id}>{p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Chi tiết luồng tiền (Detail Lines)">
          <Form.List name="details">
            {(fields) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                    <Form.Item
                      {...restField}
                    >
                      <Input 
                        disabled 
                        style={{ width: 300 }}
                        value={(() => {
                          const val = form.getFieldValue(['details', name, 'SourceExpenseID']);
                          const exp = expenses.find(e => (e.id || e.id) === val);
                          return exp ? (exp.ExpenseName || exp.ItemName || exp.expenseName || val) : val;
                        })()}
                      />
                    </Form.Item>
                    
                    <Form.Item
                      {...restField}
                    >
                      <Input 
                        disabled 
                        style={{ width: 300 }}
                        value={(() => {
                          const val = form.getFieldValue(['details', name, 'DestinationExpenseID']);
                          const exp = expenses.find(e => (e.id || e.id) === val);
                          return exp ? (exp.ExpenseName || exp.ItemName || exp.expenseName || val) : val;
                        })()}
                      />
                    </Form.Item>

                    <Form.Item
                      {...restField}
                      name={[name, 'Amount']}
                    >
                      <InputNumber 
                        style={{ width: 200 }} 
                        formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                      />
                    </Form.Item>
                  </Space>
                ))}
              </>
            )}
          </Form.List>
        </Card>
      </Form>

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
    </div>
  );
}
