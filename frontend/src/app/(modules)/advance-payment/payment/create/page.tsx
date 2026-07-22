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
import Switch from 'antd/es/switch';
import Table from 'antd/es/table';
import { SaveOutlined, SendOutlined, PlusOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const { Option } = Select;
const { Title, Text } = Typography;

export default function PaymentCreatePage() {
  const router = useRouter();
  const idempotencyKeyRef = useRef(typeof window !== 'undefined' && window.crypto?.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36));
  const [form] = Form.useForm();
  
  const [txTypes, setTxTypes] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [openAdvances, setOpenAdvances] = useState<any[]>([]);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  
  // States for calculation
  const [isAdvanceClearing, setIsAdvanceClearing] = useState(false);
  const [totalPayment, setTotalPayment] = useState(0);
  const [totalClearing, setTotalClearing] = useState(0);

  useEffect(() => {
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const [txRes, reqRes, treeRes] = await Promise.all([
        api.get('/v1/transaction-types'),
        api.get('/v1/requests?limit=100'),
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false')
      ]);
      setTxTypes(txRes.data.filter((t: any) => t.TargetEntity === 'Payment' || t.TransactionTypeCode.includes('PAY') || t.TransactionTypeCode.includes('CLEARANCE')));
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
      setOpenAdvances([]);
      return;
    }
    const selectedReq = requests.find(r => r.id === val);
    if (selectedReq?.TransactionNode?.ApprovalTreeID) {
      form.setFieldsValue({ ApprovalTreeID: selectedReq.TransactionNode.ApprovalTreeID });
    }

    if (!isAdvanceClearing) {
      setOpenAdvances([]);
      return;
    }
    // Fetch uncleared advances related to this request or user
    try {
      const res = await api.get(`/v1/advance-payment/advances?uncleared=true&limit=50`);
      // Lọc nháp tạm ở client theo request
      const advancesForReq = (res.data.data || []).filter((a: any) => a.Request?.id === val);
      setOpenAdvances(advancesForReq);
      
      // Auto fill ClearingAdvances
      form.setFieldsValue({
        ClearingAdvances: advancesForReq.map((a: any) => ({
          AdvanceID: a.id,
          TransactionSEQ: a.TransactionNode?.TransactionSEQ,
          Title: a.Title,
          RemainingClearingAmount: a.RemainingClearingAmount,
          ClearingAmount: a.RemainingClearingAmount // suggest full clearing by default
        }))
      });
      calculateTotals();
    } catch (e) {
      console.error(e);
    }
  };

  const onAdvanceClearingChange = (checked: boolean) => {
    setIsAdvanceClearing(checked);
    const reqId = form.getFieldValue('RequestID');
    if (checked && reqId) {
      onRequestChange(reqId);
    } else {
      setOpenAdvances([]);
      form.setFieldsValue({ ClearingAdvances: [] });
      calculateTotals();
    }
  };

  const calculateTotals = () => {
    const details = form.getFieldValue('Details') || [];
    const sumPayment = details.reduce((sum: number, item: any) => sum + (Number(item?.EmployeeAmount) || 0), 0);
    setTotalPayment(sumPayment);

    if (isAdvanceClearing) {
      const clearings = form.getFieldValue('ClearingAdvances') || [];
      const sumClearing = clearings.reduce((sum: number, item: any) => sum + (Number(item?.ClearingAmount) || 0), 0);
      setTotalClearing(sumClearing);
    } else {
      setTotalClearing(0);
    }
  };

  const onSave = async (submit: boolean = false) => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      
      const payload = {
        ...values,
        AdvanceClearingTransaction: isAdvanceClearing
      };

      const res = await api.post('/v1/advance-payment/payments', payload, {
        headers: { 'Idempotency-Key': idempotencyKeyRef.current }
      });
      const createdId = res.data?.data?.id || res.data?.id;

      if (submit && createdId) {
        await api.post(`/v1/advance-payment/payments/${createdId}/submit`, { transitionId: 'submit', comment: 'Trình duyệt thanh toán' });
        message.success('Đã lưu và trình duyệt Thanh toán thành công');
      } else {
        message.success('Đã lưu nháp Thanh toán thành công');
      }

      if (createdId) {
        router.push(`/advance-payment/payment/${createdId}`);
      } else {
        router.push('/advance-payment/payment');
      }
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || 'Có lỗi khi lưu Thanh toán');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/advance-payment/payment')} />
          <Title level={2} style={{ margin: 0 }}>Tạo Mới Thanh Toán / Hoàn Ứng</Title>
        </Space>
        <Space>
          <Button type="primary" icon={<SendOutlined />} onClick={() => onSave(false)} loading={loading}>Lưu & Xem chi tiết</Button>
        </Space>
      </div>

      <Form 
        form={form} 
        layout="vertical" 
        initialValues={{ Details: [{}], ClearingAdvances: [] }}
        onValuesChange={calculateTotals}
      >
        <Card title="Thông Tin Chung" className="mb-6 shadow-sm">
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item name="Title" label="Tiêu đề / Lý do thanh toán" rules={[{ required: true }]}>
                <Input placeholder="Vd: Thanh toán tiền mua thiết bị..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="TransactionTypeID" label="Loại Thanh toán" rules={[{ required: true }]}>
                <Select placeholder="Chọn loại thanh toán">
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
            <Col span={12} className="flex items-center">
              <Form.Item label="Chế độ Cấn trừ Tạm ứng (Advance Clearance)" className="mb-0">
                <Switch 
                  checked={isAdvanceClearing} 
                  onChange={onAdvanceClearingChange} 
                  checkedChildren="Có" 
                  unCheckedChildren="Không"
                />
                <span className="ml-3 text-gray-500 italic">Bật nếu thanh toán này dùng để hoàn ứng/cấn trừ các phiếu tạm ứng cũ.</span>
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {isAdvanceClearing ? (
          <Row gutter={24}>
            {/* Cột trái: Hóa đơn thực tế */}
            <Col span={12}>
              <Card title="Hóa đơn Thanh toán thực tế" className="shadow-sm h-full">
                <Form.List name="Details">
                  {(fields, { add, remove }) => (
                    <>
                      {fields.map(({ key, name, ...restField }) => (
                        <Card size="small" key={key} className="mb-3 bg-gray-50">
                          <Row gutter={8}>
                            <Col span={24}>
                              <Form.Item {...restField} name={[name, 'Description']} label="Diễn giải" rules={[{ required: true }]}>
                                <Input placeholder="Vd: Tiền taxi..." />
                              </Form.Item>
                            </Col>
                            <Col span={20}>
                              <Form.Item {...restField} name={[name, 'EmployeeAmount']} label="Số tiền đề nghị" rules={[{ required: true }]}>
                                <InputNumber 
                                  className="w-full"
                                  formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                  parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                                  min={0}
                                />
                              </Form.Item>
                            </Col>
                            <Col span={4} className="flex items-end pb-1">
                              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
                            </Col>
                          </Row>
                        </Card>
                      ))}
                      <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} block>
                        Thêm hóa đơn/khoản chi
                      </Button>
                    </>
                  )}
                </Form.List>
              </Card>
            </Col>

            {/* Cột phải: Chọn phiếu tạm ứng để cấn trừ */}
            <Col span={12}>
              <Card title="Các phiếu Tạm ứng cần cấn trừ" className="shadow-sm h-full border-blue-200">
                <Form.List name="ClearingAdvances">
                  {(fields, { remove }) => (
                    <>
                      {fields.map(({ key, name, ...restField }) => (
                        <Card size="small" key={key} className="mb-3 bg-blue-50 border-blue-100">
                          <Form.Item {...restField} name={[name, 'AdvanceID']} hidden><Input /></Form.Item>
                          <Row gutter={16}>
                            <Col span={20}>
                              <Form.Item shouldUpdate noStyle>
                                {({ getFieldValue }) => {
                                  const seq = getFieldValue(['ClearingAdvances', name, 'TransactionSEQ']);
                                  const title = getFieldValue(['ClearingAdvances', name, 'Title']);
                                  const remain = getFieldValue(['ClearingAdvances', name, 'RemainingClearingAmount']);
                                  return (
                                    <div className="mb-2">
                                      <div className="font-semibold text-blue-800">{seq} - {title}</div>
                                      <div className="text-xs text-gray-500">Dư nợ còn lại: {Number(remain).toLocaleString()} đ</div>
                                    </div>
                                  )
                                }}
                              </Form.Item>
                              <Form.Item {...restField} name={[name, 'ClearingAmount']} label="Số tiền cấn trừ đợt này" rules={[{ required: true }]}>
                                <InputNumber 
                                  className="w-full"
                                  formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                  parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                                  min={0}
                                />
                              </Form.Item>
                            </Col>
                            <Col span={4} className="flex items-center justify-center">
                              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
                            </Col>
                          </Row>
                        </Card>
                      ))}
                      {fields.length === 0 && (
                        <div className="text-center p-4 text-gray-400 italic">
                          Không có phiếu tạm ứng nào khả dụng để cấn trừ cho Tờ trình này.
                        </div>
                      )}
                    </>
                  )}
                </Form.List>
              </Card>
            </Col>

            {/* Tóm tắt tính toán */}
            <Col span={24} className="mt-6">
              <Card className="bg-gray-800 text-white shadow-lg">
                <Row>
                  <Col span={8} className="text-center border-r border-gray-600">
                    <div className="text-gray-400 mb-1">Tổng tiền đề nghị thanh toán</div>
                    <div className="text-2xl font-bold">{totalPayment.toLocaleString()} đ</div>
                  </Col>
                  <Col span={8} className="text-center border-r border-gray-600">
                    <div className="text-gray-400 mb-1">Tổng tiền tạm ứng cấn trừ (-)</div>
                    <div className="text-2xl font-bold text-blue-300">{totalClearing.toLocaleString()} đ</div>
                  </Col>
                  <Col span={8} className="text-center">
                    <div className="text-gray-400 mb-1">Chênh lệch (Phải chi thêm / Thu hồi)</div>
                    <div className={`text-3xl font-bold ${totalPayment - totalClearing > 0 ? 'text-red-400' : 'text-green-400'}`}>
                      {(totalPayment - totalClearing).toLocaleString()} đ
                    </div>
                    <div className="text-xs mt-1">
                      {totalPayment - totalClearing > 0 ? '(Công ty chi thêm cho NV)' : (totalPayment - totalClearing < 0 ? '(NV hoàn lại cho Công ty)' : '(Vừa đủ)')}
                    </div>
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>
        ) : (
          <Card title="Chi Tiết Hóa Đơn Thanh Toán (Direct Payment)" className="shadow-sm">
            <Form.List name="Details">
              {(fields, { add, remove }) => (
                <>
                  <Row gutter={8} className="font-semibold text-gray-600 mb-2 px-2 hidden md:flex">
                    <Col span={16}>Diễn giải</Col>
                    <Col span={6}>Số tiền (VNĐ)</Col>
                    <Col span={2}></Col>
                  </Row>
                  
                  {fields.map(({ key, name, ...restField }) => (
                    <Row gutter={8} key={key} className="mb-2 items-start border-b border-gray-100 pb-2 md:border-none md:pb-0">
                      <Col xs={24} md={16} className="mb-2 md:mb-0">
                        <Form.Item {...restField} name={[name, 'Description']} className="mb-0" rules={[{ required: true }]}>
                          <Input placeholder="Nhập diễn giải chi tiết" />
                        </Form.Item>
                      </Col>
                      
                      <Col xs={24} md={6} className="mb-2 md:mb-0">
                        <Form.Item {...restField} name={[name, 'EmployeeAmount']} className="mb-0" rules={[{ required: true }]}>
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
                      Thêm khoản thanh toán
                    </Button>
                    <div className="text-lg font-bold">
                      Tổng cộng: <span className="text-blue-600">{totalPayment.toLocaleString()} VNĐ</span>
                    </div>
                  </div>
                </>
              )}
            </Form.List>
          </Card>
        )}
      </Form>
    </div>
  );
}
