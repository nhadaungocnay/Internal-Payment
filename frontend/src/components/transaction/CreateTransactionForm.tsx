'use client';
import React, { useEffect, useState, useRef } from 'react';
import { Form, Input, Select, Button, Card } from 'antd';
import { message } from '@/lib/feedback';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';

export default function CreateTransactionForm() {
  const [form] = Form.useForm();
  const router = useRouter();
  const [types, setTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());

  useEffect(() => {
    fetchTypes();
  }, []);

  const fetchTypes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/transaction-types?Active=true');
      // res.data could be array or { data: [] } depending on API design
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setTypes(data);
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải danh sách loại giao dịch');
    } finally {
      setLoading(false);
    }
  };

  const onFinish = async (values: any) => {
    setSubmitting(true);
    try {
      const { transactionTypeId, title, referenceId, ...payload } = values;
      const dataToPost = {
        transactionTypeId,
        title,
        referenceId,
        payload
      };
      await api.post('/v1/transactions', dataToPost, {
        headers: {
          'Idempotency-Key': idempotencyKey.current,
        },
      });
      message.success('Tạo giao dịch thành công');
      router.push('/transaction');
    } catch (err) {
      console.error(err);
      message.error('Có lỗi xảy ra khi tạo giao dịch');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card title="Tạo Đề Nghị Giao Dịch Mới" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
      >
        <Form.Item
          name="transactionTypeId"
          label="Loại giao dịch"
          rules={[{ required: true, message: 'Vui lòng chọn loại giao dịch' }]}
        >
          <Select
            showSearch
            placeholder="Chọn loại giao dịch"
            loading={loading}
            options={types.map(t => ({ value: t.id, label: `${t.TransactionTypeCode} - ${t.TransactionTypeName}` }))}
            filterOption={(input, option) =>
              (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
            }
          />
        </Form.Item>

        <Form.Item
          name="title"
          label="Tiêu đề giao dịch"
          rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
        >
          <Input placeholder="Nhập tiêu đề giao dịch (VD: Đề nghị thanh toán tiếp khách)" />
        </Form.Item>

        <Form.Item
          name="referenceId"
          label="Mã tham chiếu (Tùy chọn)"
        >
          <Input placeholder="Mã chứng từ liên quan nếu có" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block>
            Tạo Giao Dịch
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
}
