'use client';

import React, { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Card, Row, Col, Space, InputNumber, message, Typography, Progress } from 'antd';
import { SaveOutlined, SendOutlined, PlusOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const { Option } = Select;
const { Title, Text } = Typography;

export default function RequestCreatePage() {
  const router = useRouter();
  const [form] = Form.useForm();
  
  const [txTypes, setTxTypes] = useState<any[]>([]);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [budgetAvail, setBudgetAvail] = useState<{ limit: number, available: number } | null>(null);

  useEffect(() => {
    fetchLookups();
  }, []);

  const fetchLookups = async () => {
    try {
      const [txRes, treeRes, prodRes, expRes, unitRes, empRes] = await Promise.all([
        api.get('/v1/transaction-types'),
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false'),
        api.get('/product/items?withDeleted=true'),
        api.get('/expense/items?withDeleted=true'),
        api.get('/product/units'),
        api.get('/org/employees', { params: { active: true } })
      ]);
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
      setBudgetPeriods(res.data);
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

  const handleProductChange = (productId: string, name: number) => {
    const product = products.find(p => (p.id || p.id) === productId);
    if (product) {
      const details = form.getFieldValue('Details') || [];
      const currentDetail = details[name] || {};
      
      form.setFieldsValue({
        Details: {
          ...details,
          [name]: {
            ...currentDetail,
            ExpenseID: product.DefaultExpenseID || product.ExpenseID || currentDetail.ExpenseID,
            UnitID: product.DefaultUnitID || product.UnitID || currentDetail.UnitID,
            Price: product.DefaultPrice || currentDetail.Price || 0,
          }
        }
      });
    }
  };

  const onSave = async () => {
    try {
      const values = await form.validateFields();
      setLoading(true);
      const res = await api.post('/v1/requests', values);
      message.success('Đã lưu Tờ trình thành công');
      // res.data should have the created request (id)
      const createdId = res.data?.id || res.data?.id;
      if (createdId) {
        router.push(`/request/${createdId}`);
      } else {
        router.push('/request');
      }
    } catch (err: any) {
      if (err.errorFields) return; // Validation error
      message.error(err.response?.data?.message || 'Có lỗi khi lưu Tờ trình');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => router.push('/request')} />
          <Title level={2} style={{ margin: 0 }}>Tạo Mới Tờ Trình Mua Sắm</Title>
        </Space>
        <Space>
          <Button icon={<SaveOutlined />} onClick={onSave} loading={loading}>Lưu Nháp</Button>
          <Button type="primary" icon={<SendOutlined />} onClick={onSave} loading={loading}>Lưu & Xem chi tiết</Button>
        </Space>
      </div>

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
                <Select placeholder="Chọn loại (CAPEX, OPEX...)">
                  {txTypes.map(t => <Option key={t.id} value={t.id}>{t.TransactionTypeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="ApprovalTreeID" label="Cây phê duyệt" rules={[{ required: true }]}>
                <Select placeholder="Chọn quy trình duyệt" onChange={onApprovalTreeChange}>
                  {approvalTrees.map(t => <Option key={t.id} value={t.id}>{t.TreeName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="BudgetPeriodID" label="Nguồn Ngân sách" rules={[{ required: true }]}>
                <Select placeholder="Chọn quỹ ngân sách" onChange={onBudgetPeriodChange}>
                  {budgetPeriods.map(b => <Option key={b.id || b.id} value={b.id || b.id}>{b.BudgetPeriodName || b.Budget?.BudgetName}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="RequesterID" label="Người đề nghị" rules={[{ required: true }]}>
                <Select showSearch placeholder="Chọn người đề nghị" optionFilterProp="children">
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
                    const total = details.reduce((sum: number, item: any) => sum + ((Number(item?.Price) || 0) * (Number(item?.Quantity) || 0)), 0);
                    
                    return (
                      <div className="mt-2 text-right">
                        <Text type="secondary" className="mr-2">Tổng tiền đề nghị:</Text>
                        <Text type="success" strong style={{ fontSize: '16px' }}>{total.toLocaleString()} đ</Text>
                      </div>
                    );
                  }}
                </Form.Item>
              )}
            </Col>
          </Row>
        </Card>

        <Card title="Chi Tiết Hàng Hoá / Dịch Vụ" className="shadow-sm">
          <Form.List name="Details">
            {(fields, { add, remove }) => (
              <>
                {/* Header row for DataGrid */}
                <Row gutter={8} className="font-semibold text-gray-600 mb-2 px-2 hidden md:flex">
                  <Col span={4}>Sản phẩm</Col>
                  <Col span={4}>Hạng mục Chi phí</Col>
                  <Col span={4}>Diễn giải</Col>
                  <Col span={2}>ĐVT</Col>
                  <Col span={3}>Đơn giá</Col>
                  <Col span={3}>Số lượng</Col>
                  <Col span={3}>Thành tiền</Col>
                  <Col span={1}></Col>
                </Row>
                
                {fields.map(({ key, name, ...restField }) => (
                  <Row gutter={8} key={key} className="mb-2 items-start border-b border-gray-100 pb-2 md:border-none md:pb-0">
                    <Col xs={24} md={4} className="mb-2 md:mb-0">
                      <Form.Item {...restField} name={[name, 'ProductID']} className="mb-0">
                        <Select 
                          showSearch
                          placeholder="Chọn SP..."
                          optionFilterProp="children"
                          onChange={(val) => handleProductChange(val, name)}
                        >
                          {products.map(p => <Option key={p.id || p.id} value={p.id || p.id}>{p.ProductName || p.ItemName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    
                    <Col xs={24} md={4} className="mb-2 md:mb-0">
                      <Form.Item {...restField} name={[name, 'ExpenseID']} className="mb-0">
                        <Select showSearch placeholder="Hạng mục..." optionFilterProp="children">
                          {expenses.map(e => <Option key={e.id || e.id} value={e.id || e.id}>{e.ExpenseName || e.ItemName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>

                    <Col xs={24} md={4} className="mb-2 md:mb-0">
                      <Form.Item {...restField} name={[name, 'Description']} className="mb-0">
                        <Input placeholder="Diễn giải..." />
                      </Form.Item>
                    </Col>
                    
                    <Col xs={12} md={2} className="mb-2 md:mb-0">
                      <Form.Item {...restField} name={[name, 'UnitID']} className="mb-0">
                        <Select placeholder="ĐVT">
                          {units.map(u => <Option key={u.id || u.id} value={u.id || u.id}>{u.UnitName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    
                    <Col xs={12} md={3} className="mb-2 md:mb-0">
                      <Form.Item {...restField} name={[name, 'Price']} className="mb-0">
                        <InputNumber 
                          className="w-full"
                          formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                          placeholder="Đơn giá"
                        />
                      </Form.Item>
                    </Col>
                    
                    <Col xs={12} md={3}>
                      <Form.Item {...restField} name={[name, 'Quantity']} className="mb-0">
                        <InputNumber className="w-full" placeholder="SL" min={1} />
                      </Form.Item>
                    </Col>
                    
                    <Col xs={12} md={3}>
                      <Form.Item shouldUpdate={(prev, curr) => prev.Details?.[name] !== curr.Details?.[name]} className="mb-0">
                        {({ getFieldValue }) => {
                          const price = getFieldValue(['Details', name, 'Price']) || 0;
                          const qty = getFieldValue(['Details', name, 'Quantity']) || 0;
                          return <div className="p-1 px-3 bg-gray-50 border rounded text-right font-medium">{(price * qty).toLocaleString()}</div>;
                        }}
                      </Form.Item>
                    </Col>
                    
                    <Col xs={24} md={1} className="flex justify-end items-center h-8">
                      <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
                    </Col>
                  </Row>
                ))}
                
                <div className="mt-4 flex justify-between border-t pt-4">
                  <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />}>
                    Thêm dòng chi tiết
                  </Button>
                  
                  <Form.Item shouldUpdate={(prev, curr) => prev.Details !== curr.Details} noStyle>
                    {({ getFieldValue }) => {
                      const details = getFieldValue('Details') || [];
                      const total = details.reduce((sum: number, item: any) => sum + ((Number(item?.Price) || 0) * (Number(item?.Quantity) || 0)), 0);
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
