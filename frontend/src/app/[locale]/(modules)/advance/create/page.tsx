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
import { message } from '@/lib/feedback';
import Typography from 'antd/es/typography';
import { SendOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import DatePicker from 'antd/es/date-picker';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { BudgetDryRunHint } from '@/components/shared/BudgetDryRunHint';

const { Title } = Typography;

export default function AdvanceCreatePage() {
  const router = useRouter();
  const user = useAuthStore(state => state.user);
  const idempotencyKeyRef = useRef('');
  const [form] = Form.useForm();
  const watchedBudgetPeriodId = Form.useWatch('BudgetPeriodID', form);
  const watchedAdvanceAmount = Form.useWatch('AdvanceAmount', form);
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [txTypes, setTxTypes] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [employees, setEmployees] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);

  const fetchLookups = async () => {
    try {
      const [txRes, treeRes, empRes] = await Promise.all([
        api.get('/v1/transaction-types?Active=true'),
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false'),
        api.get('/org/employees')
      ]);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setTxTypes(txRes.data.filter((t: any) => t.TargetEntity === 'Advance' || t.TransactionTypeCode.includes('ADV')));
      setApprovalTrees(treeRes.data);
      const empList = empRes.data?.data || empRes.data || [];
      setEmployees(empList);
      // Default "Người đề nghị" to the logged-in user's employee IF that employee
      // exists in the list (avoids showing a raw UUID when not linked). Only set on
      // first load — never overwrite a value the user already picked.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (!form.getFieldValue('RequesterID') && user?.employeeId && empList.some((e: any) => e.id === user.employeeId)) {
        form.setFieldsValue({ RequesterID: user.employeeId });
      }
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải dữ liệu danh mục');
    }
  };

  const onApprovalTreeChange = async (val: string) => {
    form.setFieldsValue({ BudgetPeriodID: undefined });
    if (!val) {
      setBudgetPeriods([]);
      return;
    }
    
    try {
      const res = await api.get(`/v1/budgets/periods?active=true&approvalTreeId=${val}`);
      setBudgetPeriods(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải danh sách ngân sách cho cây phê duyệt này');
    }
  };

  useEffect(() => {
    idempotencyKeyRef.current = typeof window !== 'undefined' && window.crypto?.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    // Only fetch lookup data after the user is authenticated.
    // Prevents "User not authenticated" 401 errors caused by a race condition
    // where this page mounts before the layout's /auth/me call completes.
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLookups();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const onSave = async (submit: boolean = false) => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      
      const payload = {
        ...values,
      };

      const res = await api.post('/v1/advance', payload, {
        headers: { 'Idempotency-Key': idempotencyKeyRef.current }
      });
      const createdData = res.data?.data || res.data;
      const target = createdData?.TransactionNode?.TransactionSEQ || createdData?.id;

      message.success('Đã lưu nháp Tạm ứng thành công');

      if (target) {
        router.push(`/advance/${target}`);
      } else {
        router.push('/advance');
      }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      if (err.errorFields) return; // Validation error
      message.error(err.response?.data?.message || 'Có lỗi khi lưu Tạm ứng');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-6xl mx-auto overflow-hidden">
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/advance')} />
          <Title level={2} style={{ margin: 0 }}>Tạo Mới Đề nghị Tạm ứng</Title>
        </Space>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-4">
        <Form form={form} layout="vertical">
          <Card title="Thông Tin Chung" className="mb-2 shadow-sm">

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item name="Title" label="Tiêu đề / Lý do tạm ứng" rules={[{ required: true }]}>
                <Input placeholder="Vd: Tạm ứng công tác phí..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="TransactionTypeID" label="Loại Tạm ứng" rules={[{ required: true }]}>
                <Select
                  options={txTypes.map(t => ({ value: t.id, label: t.TransactionTypeName }))}
                  placeholder="Chọn loại tạm ứng"
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true }]}>
                <Select
                  options={approvalTrees.map(t => ({ value: t.id, label: t.TreeName }))}
                  placeholder="Chọn cây phê duyệt"
                  onChange={onApprovalTreeChange}
                  showSearch
                  optionFilterProp="label"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="BudgetPeriodID" label="Kỳ ngân sách" rules={[{ required: true }]}>
                <Select
                  options={budgetPeriods.map(bp => ({ value: bp.id, label: bp.BudgetPeriodName || (bp.Period?.PeriodName ? `${bp.Period.PeriodName} - ${bp.Budget?.BudgetName || ''}` : bp.Budget?.BudgetName) }))}
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn kỳ ngân sách..."
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="RequesterID" label="Người đề nghị (Nhân viên)">
                <Select
                  options={employees.map(e => ({ value: e.id, label: e.EmployeeName }))}
                  showSearch
                  optionFilterProp="label"
                  placeholder="Chọn người đề nghị (Nhân viên)"
                />
              </Form.Item>
              {!user?.employeeId && (
                <div style={{color:'#faad14', fontSize:12, marginTop:4}}>Bạn chưa được gán nhân viên — không thể tạo (cần employeeId)</div>
              )}
            </Col>
            <Col span={12}>
              <Form.Item name="AccountantID" label="Kế toán" rules={[{ required: true }]}>
                <Select
                  options={employees.map(e => ({ value: e.id, label: e.EmployeeName }))}
                  placeholder="Chọn kế toán phụ trách"
                  showSearch
                  optionFilterProp="label"
                />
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
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                  placeholder="Nhập số tiền tạm ứng"
                  min={0}
                  style={{ width: '100%' }}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <BudgetDryRunHint
                budgetPeriodId={watchedBudgetPeriodId}
                amount={watchedAdvanceAmount}
              />
            </Col>
          </Row>
        </Card>
      </Form>
      </div>

      {/* Fixed Bottom Actions Bar */}
      <div className="flex justify-end items-center border-t pt-4 bg-[#f8fafc] flex-shrink-0 pr-2">
        <Space>
          <Button onClick={() => router.push('/advance')}>Hủy</Button>
          <Button type="primary" icon={<SendOutlined />} onClick={() => onSave(false)} loading={loading} disabled={!user?.employeeId && !['ADMIN','SYSTEM'].some(r=> (user?.roles||[]).includes(r))}>Lưu & Xem chi tiết</Button>
        </Space>
      </div>
    </div>
  );
}
