'use client';

import React, { useState, useEffect } from 'react';
import { Form, Input, Select, Button, Card, Row, Col, Space, InputNumber, message, Typography, Progress, Table, Modal } from 'antd';
import { SaveOutlined, SendOutlined, PlusOutlined, DeleteOutlined, ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const { Option } = Select;
const { Title, Text } = Typography;

export default function RequestCreatePage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [detailForm] = Form.useForm();
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingDetailIndex, setEditingDetailIndex] = useState<number | null>(null);
  
  const [details, setDetails] = useState<any[]>([]);
  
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
      const res = await api.post('/v1/requests', values);
      message.success('Đã lưu Tờ trình thành công');
      // res.data should have the created request (id)
      const createdId = res.data?.data?.id || res.data?.id;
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
                  {budgetPeriods.map(b => <Option key={b.id || b.id} value={b.id || b.id}>{b.BudgetPeriodName || (b.Period?.PeriodName ? `${b.Period.PeriodName} - ${b.Budget?.BudgetName || ''}` : b.Budget?.BudgetName)}</Option>)}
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
          
            <>
              <Table 
                dataSource={details}
                pagination={false}
                rowKey={(record, index) => index?.toString() || '0'}
                scroll={{ x: 'max-content' }}
                summary={(pageData: readonly any[]) => {
                  let total = 0;
                  pageData.forEach((item: any) => {
                    const Price = item?.Price;
                    const Quantity = item?.Quantity;
                    total += (Number(Price) || 0) * (Number(Quantity) || 0);
                  });
                  return (
                    <Table.Summary.Row>
                      <Table.Summary.Cell index={0} colSpan={6} className="text-right font-bold text-lg">
                        Tổng cộng:
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={1} colSpan={2} className="text-right font-bold text-lg text-blue-600">
                        {total.toLocaleString()} VNĐ
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  );
                }}
                columns={[
                  {
                    title: '#',
                    dataIndex: 'index',
                    key: 'index',
                    width: 50,
                    render: (text, record, index) => index + 1,
                  },
                  {
                    title: 'Sản phẩm',
                    dataIndex: 'ProductID',
                    key: 'ProductID',
                    render: (val) => products.find(p => p.id === val)?.ProductName || val
                  },
                  {
                    title: 'Hạng mục chi phí',
                    dataIndex: 'ExpenseID',
                    key: 'ExpenseID',
                    render: (val) => expenses.find(e => e.id === val)?.ExpenseName || val
                  },
                  {
                    title: 'Diễn giải',
                    dataIndex: 'Description',
                    key: 'Description',
                  },
                  {
                    title: 'ĐVT',
                    dataIndex: 'UnitID',
                    key: 'UnitID',
                    render: (val) => units.find(u => u.id === val)?.UnitName || val
                  },
                  {
                    title: 'Đơn giá',
                    dataIndex: 'Price',
                    key: 'Price',
                    align: 'right',
                    render: (val) => Number(val || 0).toLocaleString()
                  },
                  {
                    title: 'Số lượng',
                    dataIndex: 'Quantity',
                    key: 'Quantity',
                    align: 'right',
                  },
                  {
                    title: 'Thành tiền',
                    key: 'Total',
                    align: 'right',
                    render: (_, record) => (Number(record.Price || 0) * Number(record.Quantity || 0)).toLocaleString()
                  },
                  {
                    title: 'Hành động',
                    key: 'action',
                    align: 'center',
                    render: (_, record, index) => (
                      <Space>
                        <Button type="text" icon={<EditOutlined />} onClick={() => openDetailModal(index)} />
                        <Button type="text" danger icon={<DeleteOutlined />} onClick={() => removeDetail(index)} />
                      </Space>
                    )
                  }
                ]}
              />
              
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
                width={700}
                destroyOnClose
              >
                <Form form={detailForm} layout="vertical" className="mt-4">
                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item name="ProductID" label="Sản phẩm / Mặt hàng" rules={[{ required: true, message: 'Vui lòng chọn sản phẩm' }]}>
                        <Select 
                          showSearch
                          placeholder="Chọn SP..."
                          optionFilterProp="children"
                          onChange={handleDetailProductChange}
                        >
                          {products.map(p => <Option key={p.id || p.id} value={p.id || p.id}>{p.ProductName || p.ItemName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item name="ExpenseID" label="Hạng mục chi phí" rules={[{ required: true, message: 'Vui lòng chọn hạng mục' }]}>
                        <Select showSearch placeholder="Hạng mục..." optionFilterProp="children">
                          {expenses.map(e => <Option key={e.id || e.id} value={e.id || e.id}>{e.ExpenseName || e.ItemName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={24}>
                      <Form.Item name="Description" label="Diễn giải">
                        <Input placeholder="Diễn giải chi tiết..." />
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item name="UnitID" label="ĐVT" rules={[{ required: true }]}>
                        <Select placeholder="ĐVT">
                          {units.map(u => <Option key={u.id || u.id} value={u.id || u.id}>{u.UnitName}</Option>)}
                        </Select>
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item name="Price" label="Đơn giá" rules={[{ required: true }]}>
                        <InputNumber 
                          className="w-full"
                          formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
                          placeholder="Đơn giá"
                        />
                      </Form.Item>
                    </Col>
                    <Col span={8}>
                      <Form.Item name="Quantity" label="Số lượng" rules={[{ required: true }]}>
                        <InputNumber className="w-full" placeholder="SL" min={1} />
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
                          <span className="text-red-600 font-bold text-xl">{(price * qty).toLocaleString()} VNĐ</span>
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
  );
}
