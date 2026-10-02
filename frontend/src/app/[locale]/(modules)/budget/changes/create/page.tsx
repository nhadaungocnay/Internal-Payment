'use client';

import React, { useState, useRef } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Select from 'antd/es/select';
import { message } from '@/lib/feedback';
import Space from 'antd/es/space';
import InputNumber from 'antd/es/input-number';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

export default function CreateBudgetChangePage() {
  const { formatCurrency } = useSystemFormatter();
  const [form] = Form.useForm();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const idempotencyKey = useRef(crypto.randomUUID());
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: periods = [] } = useSWR<any[]>('/v1/budgets/periods', fetcher);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: expenses = [] } = useSWR<any[]>('/expense/items?withDeleted=true', fetcher);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onFinish = async (values: any) => {
    try {
      setLoading(true);
      const res = await api.post('/v1/budgets/changes', values, {
        headers: {
          'Idempotency-Key': idempotencyKey.current,
        },
      });
      message.success('Tạo yêu cầu điều chỉnh thành công!');
      const createdId = res.data?.data?.id || res.data?.id;
      if (createdId) {
        router.push(`/budget/changes/${createdId}`);
      } else {
        router.push('/budget/changes');
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tạo yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-6xl mx-auto overflow-hidden">
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold">Tạo Yêu cầu Điều chỉnh Ngân sách</h1>
        <Button onClick={() => router.push('/budget/changes')}>Quay lại</Button>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-4">
        <Row gutter={24}>
          <Col span={16}>
            <Form form={form} layout="vertical" onFinish={onFinish}>
              <Card title="Thông tin chung (Header)" className="mb-4">
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item name="Title" label="Tiêu đề / Lý do điều chỉnh" rules={[{ required: true }]}>
                <Input placeholder="Nhập lý do điều chỉnh..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Tổng tiền (Auto Sum)">
                <Form.Item shouldUpdate={(prev, curr) => prev.details !== curr.details} noStyle>
                  {({ getFieldValue }) => {
                    const details = getFieldValue('details') || [];
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const total = details.reduce((sum: number, item: any) => {
                      const val = Number(item?.Amount || 0);
                      return sum + (item?.Calculation === '-' ? -val : val);
                    }, 0);
                    return <span className="text-lg font-semibold text-blue-600 tabular-nums">{formatCurrency(total)}</span>;
                  }}
                </Form.Item>
              </Form.Item>
            </Col>
            <Col span={12}></Col>
            <Col span={24}>
              <Form.Item name="BudgetPeriodID" label="Quỹ bị điều chỉnh" rules={[{ required: true }]}>
                <Select 
                  showSearch 
                  placeholder="Chọn Quỹ"
                  optionFilterProp="label"
                  options={periods.map(p => ({ value: p.id, label: p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}` }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Chi tiết điều chỉnh (Detail Lines)">
          <Form.List name="details">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Row key={key} gutter={[8, 8]} align="middle" style={{ marginBottom: 8 }}>
                    <Col span={10}>
                      <Form.Item
                        {...restField}
                        name={[name, 'ExpenseID']}
                        rules={[{ required: true, message: 'Chọn chi phí' }]}
                      >
                        <Select 
                          style={{ width: '100%' }} 
                          showSearch 
                          placeholder="Chi phí điều chỉnh"
                          optionFilterProp="label"
                          options={expenses.map(e => ({ value: e.id || e.id, label: e.ExpenseName || e.ItemName }))}
                        />
                      </Form.Item>
                    </Col>
                    
                    <Col span={5}>
                      <Form.Item
                        {...restField}
                        name={[name, 'Calculation']}
                        rules={[{ required: true, message: 'Chọn phép tính' }]}
                      >
                        <Select style={{ width: '100%' }} placeholder="Phép tính" options={[{ value: '+', label: '+ Cấp thêm' }, { value: '-', label: '- Cắt giảm' }]} />
                      </Form.Item>
                    </Col>

                    <Col span={7}>
                      <Form.Item
                        {...restField}
                        name={[name, 'Amount']}
                        rules={[{ required: true, message: 'Nhập số tiền' }]}
                      >
                        <InputNumber 
                          style={{ width: '100%' }} 
                          placeholder="Số tiền (VNĐ)" 
                          formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                        />
                      </Form.Item>
                    </Col>

                    <Col span={2} style={{ textAlign: 'center' }}>
                      <MinusCircleOutlined onClick={() => remove(name)} style={{ color: 'red' }} />
                    </Col>
                  </Row>
                ))}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                    Thêm dòng chi tiết
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>
        </Card>
      </Form>
      </Col>
      <Col span={8}>
        <Card className="shadow-sm">
          <div className="text-gray-600 space-y-3">
            <h3 className="font-semibold text-base">Hướng dẫn</h3>
            <p>Điền đầy đủ thông tin trước khi lưu. Các trường có dấu <span className="text-red-500">*</span> là bắt buộc.</p>
            <ul className="list-disc list-inside text-sm">
              <li>Chọn quỹ cần điều chỉnh</li>
              <li>Thêm ít nhất một dòng chi tiết</li>
              <li>Chọn chi phí, loại điều chỉnh (+/-) và số tiền</li>
              <li>Số tiền tổng sẽ tự động cập nhật</li>
            </ul>
          </div>
        </Card>
      </Col>
    </Row>
    </div>

      {/* Fixed Bottom Actions Bar */}
      <div className="flex justify-end items-center border-t pt-4 bg-[#f8fafc] flex-shrink-0 pr-2">
        <Space>
          <Button onClick={() => router.push('/budget/changes')}>Hủy</Button>
          <Button type="primary" onClick={() => form.submit()} loading={loading}>
            Lưu & Xem chi tiết
          </Button>
        </Space>
      </div>
    </div>
  );
}
