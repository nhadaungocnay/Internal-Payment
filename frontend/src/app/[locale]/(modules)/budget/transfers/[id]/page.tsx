'use client';

import React, { useEffect, useState } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Select from 'antd/es/select';
import { message } from '@/lib/feedback';
import Space from 'antd/es/space';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import TransactionProgressCard from '@/components/shared/Transaction/TransactionProgressCard';
import { CollapsibleCard } from '@/components/shared/CollapsibleCard';
import { AttachmentManager } from '@/components/shared/AttachmentManager';
import { CommentBox } from '@/components/shared/CommentBox';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import WatcherWidget from '@/components/shared/Transaction/WatcherWidget';
import { HistoryOutlined, FileTextOutlined, AppstoreOutlined, MessageOutlined, PaperClipOutlined, EyeOutlined } from '@ant-design/icons';

export default function ViewBudgetTransferPage() {
  const { formatCurrency } = useSystemFormatter();
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);
  const [watcherCount, setWatcherCount] = useState<number>(0);

  const [actionLoading, setActionLoading] = useState(false);
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);

  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/periods', fetcher);
  const { data: expenses = [] } = useSWR<any[]>('/expense/items?withDeleted=true', fetcher);
  const { data: transferData, isLoading: loading, mutate: fetchLookupsAndData } = useSWR<any>(
    id ? `/v1/budgets/transfers/${id}` : null, 
    fetcher
  );

  const txNode = transferData?.transactionNode;
  const status = txNode?.StatusCode || 'N/A';
  const statusName = txNode?.StatusName || status;

  useEffect(() => {
    if (txNode) {
      setTransactionNodeId(txNode.id);
    }
  }, [txNode]);

  useEffect(() => {
    if (transferData) {
      form.setFieldsValue(transferData);
    }
  }, [transferData, form]);

  const fetchTransitions = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(Array.isArray(res.data) ? res.data : (res.data?.data || []));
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
          Chi tiết: {txNode?.TransactionSEQ || ''}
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
            </Space>
          )}
          <Button onClick={() => router.push('/budget/transfers')}>Quay lại</Button>
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form form={form} layout="vertical" disabled={true}>
            <CollapsibleCard 
              title="Thông tin phiếu điều chuyển" 
              icon={<FileTextOutlined />}
              className="mb-6"
            >
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item name="Title" label="Tiêu đề">
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="FromBudgetPeriodID" label="Kỳ ngân sách nguồn">
                    <Select placeholder="Chọn kỳ ngân sách">
                      {periods.map(p => (
                        <Select.Option key={p.id} value={p.id}>
                          {p.PeriodName || p.id}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item name="ToBudgetPeriodID" label="Kỳ ngân sách đích">
                    <Select placeholder="Chọn kỳ ngân sách">
                      {periods.map(p => (
                        <Select.Option key={p.id} value={p.id}>
                          {p.PeriodName || p.id}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={24}>
                  <Form.Item name="Reason" label="Lý do điều chuyển">
                    <Input.TextArea rows={3} />
                  </Form.Item>
                </Col>
              </Row>
            </CollapsibleCard>

            <CollapsibleCard 
              title="Chi tiết dòng điều chuyển ngân sách" 
              icon={<AppstoreOutlined />}
              badgeCount={transferData?.details?.length || 0}
              className="mb-6"
            >
              {transferData?.details && transferData.details.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-700 text-sm">
                        <th className="p-3 border-b">Hạng mục nguồn</th>
                        <th className="p-3 border-b">Hạng mục đích</th>
                        <th className="p-3 border-b">Diễn giải</th>
                        <th className="p-3 border-b text-right">Số tiền (VNĐ)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {transferData.details.map((d: any, idx: number) => {
                        const fromExpense = expenses.find(e => (e.id || e.id) === d.FromExpenseID);
                        const toExpense = expenses.find(e => (e.id || e.id) === d.ToExpenseID);
                        return (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="p-3">{fromExpense?.ExpenseName || d.FromExpenseID || 'N/A'}</td>
                            <td className="p-3">{toExpense?.ExpenseName || d.ToExpenseID || 'N/A'}</td>
                            <td className="p-3 text-gray-600">{d.Description || '-'}</td>
                            <td className="p-3 text-right font-medium tabular-nums">
                              {formatCurrency(Number(d.Amount || 0))}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-50 font-semibold">
                        <td colSpan={3} className="p-3 text-right">Tổng cộng:</td>
                        <td className="p-3 text-right text-blue-600 tabular-nums">
                          {formatCurrency(transferData?.details?.reduce((sum: number, item: any) => sum + (Number(item?.Amount) || 0), 0) || 0)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center text-gray-400">Chưa có chi tiết điều chuyển</div>
              )}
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
          {transactionNodeId && (
            <>
              <TransactionProgressCard transactionNode={txNode} status={statusName} />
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
