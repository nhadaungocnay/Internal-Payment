'use client';

import React, { useState, useEffect, useRef } from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import Button from 'antd/es/button';
import Card from 'antd/es/card';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Space from 'antd/es/space';
import InputNumber from 'antd/es/input-number';
import message from 'antd/es/message';
import Typography from 'antd/es/typography';
import Alert from 'antd/es/alert';
import { SaveOutlined, SendOutlined, PlusOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const { Option } = Select;
const { Title, Text } = Typography;

export default function AdvanceCreatePage() {
  const router = useRouter();
  const idempotencyKeyRef = useRef(typeof window !== 'undefined' && window.crypto?.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36));
  const [form] = Form.useForm();
  
  const [txTypes, setTxTypes] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [hasDebt, setHasDebt] = useState(false);
  const [debtAmount, setDebtAmount] = useState(0);

  useEffect(() => {
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const [txRes, reqRes, treeRes] = await Promise.all([
        api.get('/v1/transaction-types'),
        api.get('/v1/requests?limit=100'), // Lấy danh sách Request để chọn
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false')
      ]);
      setTxTypes(txRes.data.filter((t: any) => t.TargetEntity === 'Advance' || t.TransactionTypeCode.includes('ADV')));
      setRequests(reqRes.data.data || reqRes.data);
      setApprovalTrees(treeRes.data);
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải dữ liệu danh mục');
    }
  };

  const onRequestChange = async (val: string) => {
    if (!val) {
      form.setFieldsValue({ ApprovalTreeID: undefined });
      setHasDebt(false);
      return;
    }
    const selectedReq = requests.find(r => r.id === val);
    if (selectedReq?.TransactionNode?.ApprovalTreeID) {
      form.setFieldsValue({ ApprovalTreeID: selectedReq.TransactionNode.ApprovalTreeID });
    }
    // Giả lập kiểm tra dư nợ tạm ứng của người dùng (trong thực tế gọi API kiểm tra công nợ)
    // Mock for demonstration:
    const randomDebt = Math.random() > 0.5 ? 5000000 : 0;
    if (randomDebt > 0) {
      setHasDebt(true);
      setDebtAmount(randomDebt);
    } else {
      setHasDebt(false);
      setDebtAmount(0);
    }
  };

  const onSave = async (submit: boolean = false) => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      
      const payload = {
        ...values,
      };

      const res = await api.post('/v1/advance-payment/advances', payload, {
        headers: { 'Idempotency-Key': idempotencyKeyRef.current }
      });
      const createdId = res.data?.data?.id || res.data?.id;

      if (submit && createdId) {
        // Mock transition ID for submission
        await api.post(`/v1/advance-payment/advances/${createdId}/submit`, { transitionId: 'submit', comment: 'Trình duyệt tạm ứng' });
        message.success('Đã lưu và trình duyệt Tạm ứng thành công');
      } else {
        message.success('Đã lưu nháp Tạm ứng thành công');
      }

      if (createdId) {
        router.push(`/advance-payment/advance/${createdId}`);
      } else {
        router.push('/advance-payment/advance');
      }
    } catch (err: any) {
      if (err.errorFields) return; // Validation error
      message.error(err.response?.data?.message || 'Có lỗi khi lưu Tạm ứng');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/advance-payment/advance')} />
          <Title level={2} style={{ margin: 0 }}>Tạo Mới Đề nghị Tạm ứng</Title>
        </Space>
        <Space>
          <Button type="primary" icon={<SendOutlined />} onClick={() => onSave(false)} loading={loading}>Lưu & Xem chi tiết</Button>
        </Space>
      </div>

      <Form form={form} layout="vertical" initialValues={{ Details: [{}] }}>
        <Card title="Thông Tin Chung" className="mb-6 shadow-sm">
          {hasDebt && (
            <Alert
              message="Cảnh báo Công nợ Tạm ứng"
              description={`Bạn đang còn dư nợ tạm ứng chưa hoàn ứng là ${debtAmount.toLocaleString()} VNĐ. Hãy cân nhắc hoàn ứng trước khi tạo thêm yêu cầu mới.`}
              type="warning"
              showIcon
              className="mb-4"
            />
          )}

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item name="Title" label="Tiêu đề / Lý do tạm ứng" rules={[{ required: true }]}>
                <Input placeholder="Vd: Tạm ứng công tác phí..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="TransactionTypeID" label="Loại Tạm ứng" rules={[{ required: true }]}>
                <Select placeholder="Chọn loại tạm ứng">
                  {txTypes.map(t => <Option key={t.id} value={t.id}>{t.TransactionTypeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="RequestID" label="Tờ trình tham chiếu">
                <Select showSearch allowClear placeholder="Chọn tờ trình liên quan" onChange={onRequestChange} optionFilterProp="children">
                  {requests.map(r => <Option key={r.id} value={r.id}>
                    {r.TransactionNode?.TransactionSEQ} - {r.Title}
                  </Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true }]}>
                <Select placeholder="Chọn cây phê duyệt (Bắt buộc)">
                  {approvalTrees.map(t => <Option key={t.id} value={t.id}>{t.TreeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title="Chi Tiết Khoản Tạm Ứng" className="shadow-sm">
          <Form.List name="Details">
            {(fields, { add, remove }) => (
              <>
                {/* Header row for DataGrid */}
                <Row gutter={8} className="font-semibold text-gray-600 mb-2 px-2 hidden md:flex">
                  <Col span={16}>Diễn giải (Mục đích tạm ứng)</Col>
                  <Col span={6}>Số tiền (VNĐ)</Col>
                  <Col span={2}></Col>
                </Row>
                
                {fields.map(({ key, name, ...restField }) => (
                  <Row gutter={8} key={key} className="mb-2 items-start border-b border-gray-100 pb-2 md:border-none md:pb-0">
                    <Col xs={24} md={16} className="mb-2 md:mb-0">
                      <Form.Item {...restField} name={[name, 'Description']} className="mb-0" rules={[{ required: true, message: 'Vui lòng nhập diễn giải' }]}>
                        <Input placeholder="Nhập diễn giải chi tiết" />
                      </Form.Item>
                    </Col>
                    
                    <Col xs={24} md={6} className="mb-2 md:mb-0">
                      <Form.Item {...restField} name={[name, 'Amount']} className="mb-0" rules={[{ required: true, message: 'Nhập số tiền' }]}>
                        <InputNumber 
                          className="w-full"
                          formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                          placeholder="Số tiền"
                          min={0}
                        />
                      </Form.Item>
                    </Col>
                    
                    <Col xs={24} md={2} className="flex justify-end items-center h-8">
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
                    </Col>
                  </Row>
                ))}
                
                <div className="mt-4 flex justify-between border-t pt-4">
                  <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
                    Thêm khoản mục
                  </Button>
                  
                  <Form.Item shouldUpdate={(prev, curr) => prev.Details !== curr.Details} noStyle>
                    {({ getFieldValue }) => {
                      const details = getFieldValue('Details') || [];
                      const total = details.reduce((sum: number, item: any) => sum + (Number(item?.Amount) || 0), 0);
                      return (
                        <div className="text-lg font-bold">
                          Tổng cộng: <span className="text-blue-600">{total.toLocaleString()} VNĐ</span>
                        </div>
                      );
                    }}
                  </Form.Item>
                </div>
              </>
            )}
          </Form.List>
        </Card>
      </Form>
    </div>
  );
}
