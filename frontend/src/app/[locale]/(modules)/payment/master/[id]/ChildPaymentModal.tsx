'use client';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

import React, { useState, useEffect } from 'react';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import InputNumber from 'antd/es/input-number';
import Select from 'antd/es/select';
import DatePicker from 'antd/es/date-picker';
import Alert from 'antd/es/alert';
import { message } from '@/lib/feedback';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import api from '@/lib/axios';

interface ChildPaymentModalProps {
  open: boolean;
  onCancel: () => void;
  onSuccess: () => void;
  masterProfile: any;
  remainingAmount: number;
  employees: any[];
}

export default function ChildPaymentModal({
  open,
  onCancel,
  onSuccess,
  masterProfile,
  remainingAmount,
  employees,
}: ChildPaymentModalProps) {
  const { formatCurrency } = useSystemFormatter();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [currentAmount, setCurrentAmount] = useState<number>(0);

  useEffect(() => {
    if (open && masterProfile) {
      form.setFieldsValue({
        ApprovalTreeID: masterProfile?.TransactionNode?.ApprovalTreeID,
        BudgetPeriodID: masterProfile?.BudgetPeriodID,
        RequesterID: masterProfile?.RequesterID,
        AccountantID: masterProfile?.AccountantID,
        TotalAmount: Math.min(remainingAmount, 10000000),
      });
      setCurrentAmount(Math.min(remainingAmount, 10000000));
    }
  }, [open, masterProfile, remainingAmount, form]);

  const isOverpayment = currentAmount > remainingAmount;
  const overAmount = Math.max(0, currentAmount - remainingAmount);

  const handleSubmit = async (values: any) => {
    setSubmitting(true);
    try {
      const payload = {
        Title: values.Title,
        PaymentType: 'CONTRACT_FROM_REQUEST',
        PaymentProfileID: masterProfile?.PaymentProfileID || masterProfile?.id,
        RequestID: masterProfile?.RequestID || masterProfile?.ContractID,
        BudgetPeriodID: masterProfile?.BudgetPeriodID,
        ApprovalTreeID: masterProfile?.TransactionNode?.ApprovalTreeID,
        RequesterID: values.RequesterID || masterProfile?.RequesterID,
        AccountantID: values.AccountantID || masterProfile?.AccountantID,
        TotalAmount: Number(values.TotalAmount || 0),
        AccountantTotalAmount: Number(values.TotalAmount || 0),
        OverpaymentAmount: isOverpayment ? overAmount : 0,
        ExpectedPaymentDate: values.ExpectedPaymentDate
          ? values.ExpectedPaymentDate.format('YYYY-MM-DD')
          : null,
        Notes: values.Notes,
      };

      await api.post('/v1/payments', payload);
      message.success('Tạo đợt thanh toán thành công');
      form.resetFields();
      onSuccess();
    } catch (err: any) {
      console.error(err);
      message.error(err.response?.data?.message || 'Có lỗi khi tạo đợt thanh toán');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Tạo Đợt Thanh toán Mới (Child Payment)"
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={submitting}
      width={650}
      destroyOnHidden
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        className="mt-4"
      >
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              name="Title"
              label="Tên đợt thanh toán"
              rules={[{ required: true, message: 'Vui lòng nhập tên đợt thanh toán' }]}
            >
              <Input placeholder="Ví dụ: Thanh toán đợt 2 (Nghiệm thu giai đoạn 1)" />
            </Form.Item>
          </Col>

          <Col span={12}>
            <Form.Item label="Cây phê duyệt (Kế thừa từ HĐ)">
              <Input
                value={masterProfile?.TransactionNode?.ApprovalTree?.TreeName || 'N/A'}
                disabled
              />
            </Form.Item>
          </Col>

          <Col span={12}>
            <Form.Item label="Nguồn ngân sách (Kế thừa từ HĐ)">
              <Input
                value={
                  masterProfile?.BudgetPeriod?.BudgetPeriodName ||
                  masterProfile?.BudgetPeriod?.Budget?.BudgetName ||
                  'N/A'
                }
                disabled
              />
            </Form.Item>
          </Col>

          <Col span={12}>
            <Form.Item name="RequesterID" label="Người đề nghị">
              <Select
                showSearch
                optionFilterProp="children"
                placeholder="Chọn người đề nghị"
              >
                {employees.map((e) => (
                  <Select.Option key={e.id} value={e.id}>
                    {e.EmployeeName}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          <Col span={12}>
            <Form.Item name="AccountantID" label="Kế toán phụ trách">
              <Select
                showSearch
                optionFilterProp="children"
                placeholder="Chọn kế toán"
              >
                {employees.map((e) => (
                  <Select.Option key={e.id} value={e.id}>
                    {e.EmployeeName}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          <Col span={24}>
            <Form.Item
              name="TotalAmount"
              label="Số tiền đề nghị chi (VNĐ)"
              rules={[{ required: true, message: 'Vui lòng nhập số tiền' }]}
            >
              <InputNumber
                style={{ width: '100%' }}
                min={1}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(value) => value?.replace(/\$\s?|(,*)/g, '') as any}
                onChange={(val) => setCurrentAmount(Number(val || 0))}
              />
            </Form.Item>
          </Col>

          {isOverpayment && (
            <Col span={24}>
              <Alert
                type="warning"
                showIcon
                className="mb-4"
                title="Cảnh báo Vượt hạn mức Hợp đồng"
                description={
                  <div>
                    Số tiền đợt này (<strong>{formatCurrency(currentAmount)}</strong>) lớn hơn công nợ còn lại của Hợp đồng (<strong>{formatCurrency(remainingAmount)}</strong>).
                    <div className="mt-1 text-xs text-yellow-800">
                      Phần tiền chênh lệch vượt mức (<strong>{formatCurrency(overAmount)}</strong>) sẽ được tự động trích tạm giữ trực tiếp từ Ngân sách khả dụng (Available) khi trình duyệt.
                    </div>
                  </div>
                }
              />
            </Col>
          )}

          <Col span={24}>
            <Form.Item
              name="ExpectedPaymentDate"
              label="Ngày dự kiến thanh toán (tùy chọn)"
            >
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" placeholder="Chọn ngày dự kiến xuất quỹ" />
            </Form.Item>
          </Col>

          <Col span={24}>
            <Form.Item name="Notes" label="Ghi chú đợt thanh toán">
              <Input.TextArea rows={3} placeholder="Ghi chú chi tiết đợt thanh toán..." />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}
