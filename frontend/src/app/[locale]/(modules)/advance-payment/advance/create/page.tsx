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
import DatePicker from 'antd/es/date-picker';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';

const { Option } = Select;
const { Title, Text } = Typography;

export default function AdvanceCreatePage() {
  const router = useRouter();
  const user = useAuthStore(state => state.user);
  const idempotencyKeyRef = useRef(typeof window !== 'undefined' && window.crypto?.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36));
  const [form] = Form.useForm();
  
  const [txTypes, setTxTypes] = useState<any[]>([]);
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [hasDebt, setHasDebt] = useState(false);
  const [debtAmount, setDebtAmount] = useState(0);

  useEffect(() => {
    // Only fetch lookup data after the user is authenticated.
    // Prevents "User not authenticated" 401 errors caused by a race condition
    // where this page mounts before the layout's /auth/me call completes.
    if (!user) return;
    fetchLookups();
  }, [user]);

  const fetchLookups = async () => {
    try {
      const [txRes, treeRes, empRes] = await Promise.all([
        api.get('/v1/transaction-types'),
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false'),
        api.get('/org/employees')
      ]);
      setTxTypes(txRes.data.filter((t: any) => t.TargetEntity === 'Advance' || t.TransactionTypeCode.includes('ADV')));
      setApprovalTrees(treeRes.data);
      setEmployees(empRes.data?.data || empRes.data || []);
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải dữ liệu danh mục');
    }
  };

  const onApprovalTreeChange = async (val: string) => {
    form.setFieldsValue({ BudgetPeriodID: undefined });
    setHasDebt(false);
    if (!val) {
      setBudgetPeriods([]);
      return;
    }
    
    try {
      const res = await api.get(`/v1/budgets/periods?active=true&approvalTreeId=${val}`);
      setBudgetPeriods(res.data);
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải danh sách ngân sách cho cây phê duyệt này');
    }

    try {
      const debtRes = await api.get('/v1/advance-payment/advances/my-debt');
      const realDebt = debtRes.data?.debtAmount || 0;
      if (realDebt > 0) {
        setHasDebt(true);
        setDebtAmount(realDebt);
      } else {
        setHasDebt(false);
        setDebtAmount(0);
      }
    } catch (e) {
      console.error(e);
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

      <Form form={form} layout="vertical">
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
              <Form.Item label="Người đề nghị">
                <Input value={user?.FullName || user?.Username || ''} readOnly className="bg-gray-50" />
              </Form.Item>
            </Col>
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
              <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true }]}>
                <Select placeholder="Chọn cây phê duyệt" onChange={onApprovalTreeChange}>
                  {approvalTrees.map(t => <Option key={t.id} value={t.id}>{t.TreeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="BudgetPeriodID" label="Kỳ ngân sách" rules={[{ required: true }]}>
                <Select placeholder="Chọn kỳ ngân sách...">
                  {budgetPeriods.map(bp => (
                    <Option key={bp.id} value={bp.id}>
                      {bp.PeriodName} - {bp.Department?.DepartmentName}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="AccountantID" label="Kế toán" rules={[{ required: true }]}>
                <Select placeholder="Chọn kế toán phụ trách" showSearch optionFilterProp="children">
                  {employees.map(e => <Option key={e.id} value={e.id}>{e.FullName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="ExpectedClearingDate" label="Ngày hoàn ứng" rules={[{ required: true }]}>
                <DatePicker className="w-full" format="DD/MM/YYYY" placeholder="Chọn ngày hoàn ứng" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={24}>
            <Col span={24}>
              <Form.Item name="Description" label="Diễn giải">
                <Input.TextArea rows={3} placeholder="Mô tả chi tiết mục đích tạm ứng..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="AdvanceAmount" label="Số tiền tạm ứng (VNĐ)" rules={[{ required: true, message: 'Vui lòng nhập số tiền tạm ứng' }]}>
                <InputNumber 
                  className="w-full"
                  formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                  placeholder="Nhập số tiền tạm ứng"
                  min={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
          </Row>
        </Card>
      </Form>
    </div>
  );
}
