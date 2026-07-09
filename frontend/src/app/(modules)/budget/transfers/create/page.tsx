'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, Card, Button, Select, message, Space, InputNumber, Row, Col } from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import api from '@/lib/axios';

const { Option } = Select;

export default function CreateBudgetTransferPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [periods, setPeriods] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [transferType, setTransferType] = useState<any>(null);

  useEffect(() => {
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const [pRes, eRes, tRes] = await Promise.all([
        api.get('/v1/budgets/periods'),
        api.get('/expense/items').catch(() => ({ data: [] })),
        api.get('/v1/transaction-types')
      ]);
      setPeriods(pRes.data);
      setExpenses(eRes.data);
      const types = Array.isArray(tRes.data) ? tRes.data : tRes.data?.data || [];
      const tType = types.find((t: any) => t.TargetEntity === 'BudgetTransfer');
      setTransferType(tType);
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải dữ liệu từ điển');
    }
  };

  const onFinish = async (values: any) => {
    try {
      setLoading(true);
      const res = await api.post('/v1/budgets/transfers', values);
      message.success('Tạo yêu cầu điều chuyển thành công!');
      const createdId = res.data?.data?.id || res.data?.id;
      if (createdId) {
        router.push(`/budget/transfers/${createdId}`);
      } else {
        router.push('/budget/transfers');
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tạo yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Tạo Yêu cầu Điều chuyển Ngân sách</h1>
        <Button onClick={() => router.push('/budget/transfers')}>Quay lại</Button>
      </div>

      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Card title="Thông tin chung (Header)" className="mb-4">
          <Row gutter={16}>
            <Col span={24}>
              <Form.Item name="Title" label="Tiêu đề / Lý do điều chuyển" rules={[{ required: true }]}>
                <Input placeholder="Nhập lý do điều chuyển..." />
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
              <Form.Item name="SourceBudgetPeriodID" label="Quỹ nguồn (Từ Quỹ)" rules={[{ required: true }]}>
                <Select 
                  showSearch 
                  placeholder="Chọn Quỹ nguồn"
                  filterOption={(input, option) => (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())}
                >
                  {periods.map(p => <Option key={p.id} value={p.id}>{p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="DestinationBudgetPeriodID" label="Quỹ đích (Đến Quỹ)" rules={[{ required: true }]}>
                <Select 
                  showSearch 
                  placeholder="Chọn Quỹ đích"
                  filterOption={(input, option) => (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())}
                >
                  {periods.map(p => <Option key={p.id} value={p.id}>{p.BudgetPeriodName || `${p.Budget?.BudgetName || 'N/A'} - ${p.Period?.PeriodName || 'N/A'}`}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Chi tiết luồng tiền (Detail Lines)">
          <Form.List name="details">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                    <Form.Item
                      {...restField}
                      name={[name, 'SourceExpenseID']}
                      rules={[{ required: true, message: 'Chọn chi phí nguồn' }]}
                    >
                      <Select 
                        style={{ width: 300 }} 
                        showSearch 
                        placeholder="Chi phí Nguồn"
                        filterOption={(input, option) => (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())}
                      >
                        {expenses.map(e => <Option key={e.id || e.id} value={e.id || e.id}>{e.ExpenseName || e.ItemName}</Option>)}
                      </Select>
                    </Form.Item>
                    
                    <Form.Item
                      {...restField}
                      name={[name, 'DestinationExpenseID']}
                      rules={[{ required: true, message: 'Chọn chi phí đích' }]}
                    >
                      <Select 
                        style={{ width: 300 }} 
                        showSearch 
                        placeholder="Chi phí Đích"
                        filterOption={(input, option) => (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())}
                      >
                        {expenses.map(e => <Option key={e.id || e.id} value={e.id || e.id}>{e.ExpenseName || e.ItemName}</Option>)}
                      </Select>
                    </Form.Item>

                    <Form.Item
                      {...restField}
                      name={[name, 'Amount']}
                      rules={[{ required: true, message: 'Nhập số tiền' }]}
                    >
                      <InputNumber 
                        style={{ width: 200 }} 
                        placeholder="Số tiền (VNĐ)" 
                        formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                        parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                      />
                    </Form.Item>

                    <MinusCircleOutlined onClick={() => remove(name)} style={{ color: 'red' }} />
                  </Space>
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

        <div className="mt-4 flex justify-end">
          <Button type="primary" htmlType="submit" loading={loading} size="large">
            Lưu & Xem chi tiết
          </Button>
        </div>
      </Form>
    </div>
  );
}
