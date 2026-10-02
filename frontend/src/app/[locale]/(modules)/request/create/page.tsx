'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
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
import Modal from 'antd/es/modal';
import { SendOutlined, PlusOutlined, DeleteOutlined, ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const { Option } = Select;
const { Title, Text } = Typography;

export default function RequestCreatePage() {
  const { formatCurrency } = useSystemFormatter();
  const router = useRouter();
  const idempotencyKeyRef = useRef('');
  const [form] = Form.useForm();
  const [detailForm] = Form.useForm();
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingDetailIndex, setEditingDetailIndex] = useState<number | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [details, setDetails] = useState<any[]>([]);
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [txTypes, setTxTypes] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [products, setProducts] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [expenses, setExpenses] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [units, setUnits] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [employees, setEmployees] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [budgetAvail, setBudgetAvail] = useState<{ limit: number, available: number } | null>(null);

  const fetchLookups = async () => {
    try {
      const [txRes, treeRes, prodRes, expRes, unitRes, empRes] = await Promise.all([
        api.get('/v1/transaction-types?Active=true'),
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false'),
        api.get('/product/items?withDeleted=true'),
        api.get('/expense/items?withDeleted=true'),
        api.get('/product/units'),
        api.get('/org/employees', { params: { active: true } })
      ]);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setTxTypes(txRes.data.filter((t: any) => t.TargetEntity === 'Request' || t.TransactionTypeCode.includes('REQ') || t.TransactionTypeCode.includes('CAPEX') || t.TransactionTypeCode.includes('OPEX')));
      setApprovalTrees(treeRes.data.data || treeRes.data);
      setProducts(prodRes.data);
      setExpenses(expRes.data);
      setUnits(unitRes.data);
      setEmployees(empRes.data.items || empRes.data || []);
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải dữ liệu danh mục');
    }
  };

  useEffect(() => {
    idempotencyKeyRef.current = typeof window !== 'undefined' && window.crypto?.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLookups();
  }, []);

  const onApprovalTreeChange = async (treeId: string) => {
    form.setFieldsValue({ BudgetPeriodID: undefined });
    setBudgetAvail(null);
    if (!treeId) {
      setBudgetPeriods([]);
      return;
    }

    const selectedTree = approvalTrees.find(t => (t.id || t.id) === treeId);
    if (selectedTree && selectedTree.BuyerID) {
      form.setFieldsValue({ BuyerID: selectedTree.BuyerID });
    }

    try {
      const res = await api.get(`/v1/budgets/periods?active=true&approvalTreeId=${treeId}`);
      setBudgetPeriods(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải danh sách ngân sách cho cây phê duyệt này');
    }
  };

  const onBudgetPeriodChange = async (val: string) => {
    if (!val) {
      setBudgetAvail(null);
      return;
    }
    try {
      // Mock API call to get budget availability since we might not have a dedicated endpoint yet
      // In a real scenario, call GET /v1/budget-periods/:id/availability
      const res = await api.get(`/v1/budgets/periods/${val}`);
      // Assuming BudgetPeriod has LimitAmount, AvailableAmount or similar.
      const bp = res.data;
      setBudgetAvail({
        limit: bp.LimitAmount || 1000000000,
        available: bp.AvailableAmount || 1000000000
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDetailProductChange = (productId: string) => {
    const product = products.find(p => (p.id || p.id) === productId);
    if (product) {
      detailForm.setFieldsValue({
        ExpenseID: product.DefaultExpenseID || product.ExpenseID,
        UnitID: product.DefaultUnitID || product.UnitID,
        Price: product.DefaultPrice || 0,
      });
    }
  };

  const openDetailModal = (index: number | null = null) => {
    setEditingDetailIndex(index);
    if (index !== null) {
      const currentDetails = details;
      detailForm.setFieldsValue(currentDetails[index] || {});
    } else {
      detailForm.resetFields();
    }
    setIsDetailModalOpen(true);
  };

  const removeDetail = (index: number) => {
    const currentDetails = details;
    const newDetails = [...currentDetails];
    newDetails.splice(index, 1);
    setDetails(newDetails);
  };

  const onSaveDetail = async () => {
    try {
      const values = await detailForm.validateFields();
      const currentDetails = details;
      const newDetails = [...currentDetails];
      if (editingDetailIndex !== null) {
        newDetails[editingDetailIndex] = values;
      } else {
        newDetails.push(values);
      }
      setDetails(newDetails);
      setIsDetailModalOpen(false);
    } catch (e) {
      console.error('Validation Failed:', e);
    }
  };

  const onSave = async () => {
    try {
      const values = await form.validateFields();
      values.Details = details;
      setLoading(true);
      const res = await api.post('/v1/requests', values, {
        headers: { 'Idempotency-Key': idempotencyKeyRef.current }
      });
      message.success('Đã lưu Tờ trình thành công');
      const createdData = res.data?.data || res.data;
      const target = createdData?.TransactionNode?.TransactionSEQ || createdData?.id;
      if (target) {
        router.push(`/request/${target}`);
      } else {
        router.push('/request');
      }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (err: any) {
      if (err.errorFields) return; // Validation error
      message.error(err.response?.data?.message || 'Có lỗi khi lưu Tờ trình');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-6xl mx-auto overflow-hidden">
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/request')} />
          <Title level={2} style={{ margin: 0 }}>Tạo Mới Tờ Trình Mua Sắm</Title>
        </Space>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-4">
        <Form form={form} layout="vertical" initialValues={{ Details: [{}] }}>
          <Card title="Thông Tin Chung" className="mb-6 shadow-sm">
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item name="Title" label="Tiêu đề / Lý do" rules={[{ required: true }]}>
                <Input placeholder="Vd: Xin mua laptop cho nhân sự mới..." />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="TransactionTypeID" label="Loại Tờ trình" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="children" placeholder="Chọn loại (CAPEX, OPEX...)">
                  {txTypes.map(t => <Option key={t.id} value={t.id}>{t.TransactionTypeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="children" placeholder="Chọn quy trình duyệt" onChange={onApprovalTreeChange}>
                  {approvalTrees.map(t => <Option key={t.id} value={t.id}>{t.TreeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="BudgetPeriodID" label="Nguồn Ngân sách" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="children" placeholder="Chọn quỹ ngân sách" onChange={onBudgetPeriodChange}>
                  {budgetPeriods.map(b => <Option key={b.id || b.id} value={b.id || b.id}>{b.BudgetPeriodName || (b.Period?.PeriodName ? `${b.Period.PeriodName} - ${b.Budget?.BudgetName || ''}` : b.Budget?.BudgetName)}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="RequesterID" label="Người đề nghị (Nhân viên)" rules={[{ required: true }]}>
                <Select showSearch placeholder="Chọn người đề nghị (Nhân viên)" optionFilterProp="children">
                  {employees.map(e => <Option key={e.id} value={e.id}>{e.EmployeeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="BuyerID" label="Người mua hàng">
                <Select showSearch placeholder="Chọn người mua hàng" optionFilterProp="children">
                  {employees.map(e => <Option key={e.id} value={e.id}>{e.EmployeeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={24}>
              {budgetAvail && (
                <Form.Item shouldUpdate={(prev, curr) => prev.Details !== curr.Details} noStyle>
                  {({ getFieldValue }) => {
                    const details = getFieldValue('Details') || [];
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    const total = details.reduce((sum: number, item: any) => sum + ((Number(item?.Price) || 0) * (Number(item?.Quantity) || 0)), 0);
                    
                    return (
                      <div className="mt-2 text-right">
                        <Text type="secondary" className="mr-2">Tổng tiền đề nghị:</Text>
                        <Text type="success" strong style={{ fontSize: '16px' }}>{formatCurrency(total)} đ</Text>
                      </div>
                    );
                  }}
                </Form.Item>
              )}
            </Col>
          </Row>
        </Card>

        <Card title="Chi Tiết Hàng Hoá / Dịch Vụ" className="shadow-sm">
          
            <>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-gray-700">
                      <th className="p-3 border-b text-center w-24">Hành động</th>
                      <th className="p-3 border-b text-center w-12">#</th>
                      <th className="p-3 border-b">Sản phẩm</th>
                      <th className="p-3 border-b">Hạng mục chi phí</th>
                      <th className="p-3 border-b min-w-[150px]">Diễn giải</th>
                      <th className="p-3 border-b">ĐVT</th>
                      <th className="p-3 border-b text-right">Đơn giá</th>
                      <th className="p-3 border-b text-right">SL</th>
                      <th className="p-3 border-b text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>
                    {details.length === 0 && (
                      <tr>
                        <td colSpan={9} className="p-8 text-center text-gray-400 border-b">
                          Chưa có chi tiết nào
                        </td>
                      </tr>
                    )}
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {details.map((d: any, idx: number) => (
                      <tr key={idx} className="border-b">
                        <td className="p-3 text-center">
                          <Space>
                            <Button type="text" icon={<EditOutlined />} onClick={() => openDetailModal(idx)} />
                            <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeDetail(idx)} />
                          </Space>
                        </td>
                        <td className="p-3 text-center">{idx + 1}</td>
                        <td className="p-3">{products.find(p => p.id === d.ProductID)?.ProductName || d.ProductID || 'N/A'}</td>
                        <td className="p-3">{expenses.find(e => e.id === d.ExpenseID)?.ExpenseName || d.ExpenseID || 'N/A'}</td>
                        <td className="p-3 text-gray-600 italic">{d.Description || ''}</td>
                        <td className="p-3">{units.find(u => u.id === d.UnitID)?.UnitName || d.UnitID || 'N/A'}</td>
                        <td className="p-3 text-right">{formatCurrency(Number(d.Price || 0))}</td>
                        <td className="p-3 text-right">{formatCurrency(Number(d.Quantity || 0))}</td>
                        <td className="p-3 text-right font-medium text-blue-600">
                          {formatCurrency((Number(d.Price || 0) * Number(d.Quantity || 0)))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-50">
                      <td colSpan={7} className="p-3 text-right font-bold text-lg">Tổng cộng:</td>
                      <td colSpan={2} className="p-3 text-right font-bold text-lg text-blue-600">
                        {formatCurrency(details.reduce((acc, item) => acc + (Number(item?.Price || 0) * Number(item?.Quantity || 0)), 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              
              <div className="mt-4 flex justify-between">
                <Button type="dashed" onClick={() => openDetailModal()} icon={<PlusOutlined />}>
                  Thêm dòng chi tiết
                </Button>
              </div>

              <Modal
                title={editingDetailIndex !== null ? "Sửa Chi tiết Hàng hóa / Dịch vụ" : "Thêm Chi tiết Hàng hóa / Dịch vụ"}
                open={isDetailModalOpen}
                onOk={onSaveDetail}
                onCancel={() => setIsDetailModalOpen(false)}
                width={500}
                destroyOnHidden
              >
                <Form form={detailForm} layout="vertical" className="mt-4">
                  <Row gutter={16}>
                    <Col span={24}>
                      <Form.Item name="ProductID" label="Sản phẩm / Mặt hàng" rules={[{ required: true, message: 'Vui lòng chọn sản phẩm' }]}>
                        <Select 
                          showSearch
                          placeholder="Chọn SP..."
                          optionFilterProp="children"
                          onChange={handleDetailProductChange}
                          style={{ width: '100%' }}
                        >
                          {products.map(p => <Option key={p.id || p.id} value={p.id || p.id}>{p.ProductName || p.ItemName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="ExpenseID" label="Hạng mục chi phí" rules={[{ required: true, message: 'Vui lòng chọn hạng mục' }]}>
                        <Select showSearch placeholder="Hạng mục..." optionFilterProp="children" style={{ width: '100%' }}>
                          {expenses.map(e => <Option key={e.id || e.id} value={e.id || e.id}>{e.ExpenseName || e.ItemName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="Description" label="Diễn giải">
                        <Input placeholder="Diễn giải chi tiết..." />
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="UnitID" label="ĐVT" rules={[{ required: true }]}>
                        <Select showSearch optionFilterProp="children" placeholder="ĐVT" style={{ width: '100%' }}>
                          {units.map(u => <Option key={u.id || u.id} value={u.id || u.id}>{u.UnitName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="Price" label="Đơn giá" rules={[{ required: true }]}>
                        <InputNumber 
                          style={{ width: '100%' }}
                          formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          // eslint-disable-next-line @typescript-eslint/no-explicit-any
                          parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                          placeholder="Đơn giá"
                        />
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="Quantity" label="Số lượng" rules={[{ required: true }]}>
                        <InputNumber style={{ width: '100%' }} placeholder="SL" min={1} />
                      </Form.Item>
                    </Col>
                  </Row>
                  
                  <Form.Item shouldUpdate={(prev, curr) => prev.Price !== curr.Price || prev.Quantity !== curr.Quantity} noStyle>
                    {({ getFieldValue }) => {
                      const price = getFieldValue('Price') || 0;
                      const qty = getFieldValue('Quantity') || 0;
                      return (
                        <div className="mt-4 p-4 bg-red-50 rounded-lg text-right">
                          <span className="text-gray-500 mr-2">Thành tiền:</span>
                          <span className="text-red-600 font-bold text-xl">{formatCurrency(price * qty)}</span>
                        </div>
                      );
                    }}
                  </Form.Item>
                </Form>
              </Modal>
            </>

        </Card>
      </Form>
      </div>

      {/* Fixed Bottom Actions Bar */}
      <div className="flex justify-end items-center border-t pt-4 bg-[#f8fafc] flex-shrink-0 pr-2">
        <Space>
          <Button onClick={() => router.push('/request')}>Hủy</Button>
          <Button type="primary" icon={<SendOutlined />} onClick={onSave} loading={loading}>Lưu & Xem chi tiết</Button>
        </Space>
      </div>
    </div>
  );
}
