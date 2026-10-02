'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import InputNumber from 'antd/es/input-number';
import Button from 'antd/es/button';
import Card from 'antd/es/card';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import { SendOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const METHOD_OPTIONS = [
  { value: 'CASH', label: 'Tiền mặt' },
  { value: 'BANK', label: 'Chuyển khoản' },
  { value: 'SALARY_DEDUCTION', label: 'Cấn trừ lương' },
];

interface AdvanceOption {
  id: string;
  Title?: string;
  AdvanceAmount?: number;
  RemainingClearingAmount?: number;
  RequesterID?: string;
  TransactionNode?: { TransactionSEQ?: string };
}

/**
 * Create Draft form for an Advance Refund (Phiếu thu hồi tạm ứng).
 * Selects an original Advance (with remaining clearing amount), amount,
 * method and reason, then POSTs to /v1/advance-refund to save as DRAFT
 * and redirects to the detail page. Mirrors PaymentCreateForm but simpler —
 * this is a draft, no workflow split / budget period needed.
 */
export function AdvanceRefundCreateForm() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const [form] = Form.useForm();
  const [advances, setAdvances] = useState<AdvanceOption[]>([]);
  const [txTypeId, setTxTypeId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const idempotencyKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = `${Math.random().toString(36).substring(2)}${Date.now().toString(36)}`;
    }
  }, []);

  const fetchData = async () => {
    try {
      const [advRes, txRes] = await Promise.all([
        api.get('/v1/advance', { params: { uncleared: true, limit: 100 } }),
        api.get('/v1/transaction-types?Active=true'),
      ]);
      setAdvances(advRes.data?.data || advRes.data || []);
      const txTypes: any[] = txRes.data?.data || txRes.data || [];
      const refundType = txTypes.find(
        (t) => t.TransactionTypeCode === 'ADVANCE_REFUND' && t.Active !== false,
      );
      if (refundType) {
        setTxTypeId(refundType.id);
      }
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải dữ liệu khởi tạo');
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchData();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const onAdvanceChange = (advanceId: string) => {
    const adv = advances.find((a) => a.id === advanceId);
    if (!adv) return;
    form.setFieldsValue({
      Title: `Hoàn tạm ứng ${adv.Title || ''}`.trim(),
      RequesterID: adv.RequesterID,
      Amount: adv.RemainingClearingAmount || undefined,
    });
  };

  const onSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);

      const payload = {
        ...(txTypeId ? { TransactionTypeID: txTypeId } : {}),
        AdvanceID: values.AdvanceID,
        Title: values.Title,
        Amount: Number(values.Amount) || 0,
        Method: values.Method,
        Reason: values.Reason,
        ...(values.RequesterID ? { RequesterID: values.RequesterID } : {}),
      };

      const res = await api.post('/v1/advance-refund', payload, {
        headers: { 'Idempotency-Key': idempotencyKeyRef.current },
      });
      const createdData = res.data?.data || res.data;
      const target = createdData?.TransactionNode?.TransactionSEQ || createdData?.id;

      message.success('Đã lưu nháp Phiếu thu hồi tạm ứng thành công');

      if (target) router.push(`/advance-refund/${target}`);
      else router.push('/advance-refund');
    } catch (err) {
      const e = err as {
        errorFields?: unknown;
        response?: { data?: { message?: string } };
      };
      if (e?.errorFields) return;
      message.error(e?.response?.data?.message || 'Có lỗi khi lưu Phiếu thu hồi tạm ứng');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-4xl mx-auto overflow-hidden">
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/advance-refund')} />
          <h1 className="text-2xl font-semibold">Tạo Phiếu Thu hồi Tạm ứng</h1>
        </Space>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-4">
        <Form form={form} layout="vertical">
          <Card title="Thông tin chung" className="mb-6 shadow-sm">
            <Row gutter={24}>
              <Col span={24}>
                <Form.Item name="AdvanceID" label="Phiếu tạm ứng gốc" rules={[{ required: true, message: 'Vui lòng chọn phiếu tạm ứng' }]}>
                  <Select
                    placeholder="Chọn phiếu tạm ứng còn dư (Chờ hoàn ứng > 0)"
                    showSearch
                    optionFilterProp="label"
                    onChange={onAdvanceChange}
                    options={advances.map(a => ({
                      value: a.id,
                      label: `${a.TransactionNode?.TransactionSEQ || ''} — ${a.Title || ''} (còn: ${formatCurrency(Number(a.RemainingClearingAmount || 0))} VNĐ)`,
                    }))}
                  />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item name="Title" label="Tiêu đề" rules={[{ required: true }]}>
                  <Input placeholder="Vd: Hoàn tạm ứng mua thiết bị..." />
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item name="Amount" label="Số tiền hoàn lại" rules={[{ required: true, message: 'Vui lòng nhập số tiền' }]}>
                  <InputNumber
                    style={{ width: '100%' }}
                    min={1}
                    placeholder="Số tiền hoàn ứng"
                  />
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item name="Method" label="Phương thức hoàn ứng" rules={[{ required: true }]}>
                  <Select
                    placeholder="Chọn phương thức"
                    options={METHOD_OPTIONS}
                  />
                </Form.Item>
              </Col>

              <Form.Item name="RequesterID" hidden={true}>
                <Input />
              </Form.Item>

              <Col span={24}>
                <Form.Item name="Reason" label="Lý do" rules={[{ required: true, message: 'Vui lòng nhập lý do' }]}>
                  <Input.TextArea rows={3} placeholder="Nhập lý do thu hồi tạm ứng..." />
                </Form.Item>
              </Col>
            </Row>
          </Card>
        </Form>
      </div>

      {/* Fixed Bottom Actions Bar */}
      <div className="flex justify-end items-center border-t pt-4 bg-[#f8fafc] flex-shrink-0 pr-2">
        <Space>
          <Button onClick={() => router.push('/advance-refund')}>Hủy</Button>
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={onSave}
            loading={loading}
          >
            Lưu & Xem chi tiết
          </Button>
        </Space>
      </div>
    </div>
  );
}