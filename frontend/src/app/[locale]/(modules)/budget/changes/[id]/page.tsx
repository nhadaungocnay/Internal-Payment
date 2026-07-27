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

const { Option } = Select;

export default function ViewBudgetChangePage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const [actionLoading, setActionLoading] = useState(false);
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [isGraphOpen, setIsGraphOpen] = useState(false);
  const [isWfOpen, setIsWfOpen] = useState(false);

  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/periods', fetcher);
  const { data: expenses = [] } = useSWR<any[]>('/expense/items?withDeleted=true', fetcher);
  const { data: changeData, isLoading: loading, mutate: fetchLookupsAndData } = useSWR<any>(
    id ? `/v1/budgets/changes/${id}` : null, 
    fetcher
  );

  const txNode = changeData?.transactionNode;
  const status = txNode?.StatusCode || 'N/A';

  useEffect(() => {
    if (txNode) {
      setTransactionNodeId(txNode.id);
    }
  }, [txNode]);

  useEffect(() => {
    if (changeData) {
      form.setFieldsValue(changeData);
    }
  }, [changeData, form]);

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
        <h1 className="text-2xl font-bold flex items-center gap-3">
          Chi tiết Yêu cầu Điều chỉnh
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
          <Button onClick={() => router.push('/budget/changes')}>Quay lại</Button>
        </Space>
      </div>

      <Form form={form} layout="vertical" disabled={true}>
        <Card title="Thông tin chung (Header)" className="mb-4">
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item name="Title" label="Tiêu đề / Lý do điều chỉnh">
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
            <Col span={24}>
              <Form.Item name="BudgetPeriodID" label="Quỹ bị điều chỉnh">
                <Select>
                  {periods.map(p => <Option key={p.id} value={p.id}>{p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Chi tiết điều chỉnh (Detail Lines)">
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
                        style={{ width: 400 }}
                        value={(() => {
                          const val = form.getFieldValue(['details', name, 'ExpenseID']);
                          const exp = expenses.find(e => (e.id || e.id) === val);
                          return exp ? (exp.ExpenseName || exp.ItemName || exp.expenseName || val) : val;
                        })()}
                      />
                    </Form.Item>
                    
                    <Form.Item
                      {...restField}
                      name={[name, 'Calculation']}
                    >
                      <Select style={{ width: 150 }}>
                        <Option value="+">+ Cấp thêm</Option>
                        <Option value="-">- Cắt giảm</Option>
                      </Select>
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
