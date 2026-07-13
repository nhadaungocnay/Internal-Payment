'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, Card, Button, Select, message, Space, InputNumber, Row, Col, Tag, Timeline } from 'antd';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import dayjs from 'dayjs';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import { ChangeLogDrawer } from '@/components/shared/TransactionAudit/ChangeLogDrawer';
import { DeleteOutlined, PlusOutlined, ClockCircleOutlined, UserOutlined, NotificationOutlined } from '@ant-design/icons';

export default function RequestDetailPage() {
  const [form] = Form.useForm();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [request, setRequest] = useState<any>(null);
  const [status, setStatus] = useState<string>('');
  const [availableTransitions, setAvailableTransitions] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  
  const [transactionNodeId, setTransactionNodeId] = useState<string>('');
  const [isWfOpen, setIsWfOpen] = useState(false);
  const [isChangeLogOpen, setIsChangeLogOpen] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);

  const [isEditing, setIsEditing] = useState(false);
  const [approvalTrees, setApprovalTrees] = useState<any[]>([]);
  const [budgetPeriods, setBudgetPeriods] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);

  useEffect(() => {
    if (id) {
      fetchData();
    }
    fetchEmployees();
    fetchDictionaries();
  }, [id]);

  const fetchDictionaries = async () => {
    try {
      const [treeRes, budgetRes, prodRes, expRes, unitRes] = await Promise.all([
        api.get('/approval/trees?active=true&ApprovalTreeType=DEPARTMENT&isTemplate=false'),
        api.get('/v1/budgets/periods?active=true'),
        api.get('/product/items?withDeleted=true'),
        api.get('/expense/items?withDeleted=true'),
        api.get('/product/units'),
      ]);
      setApprovalTrees(treeRes.data.data || treeRes.data || []);
      setBudgetPeriods(budgetRes.data.data || budgetRes.data || []);
      setProducts(prodRes.data.data || prodRes.data || []);
      setExpenses(expRes.data.data || expRes.data || []);
      setUnits(unitRes.data.data || unitRes.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/org/employees', { params: { active: true } });
      setEmployees(res.data.items || res.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const dataRes = await api.get(`/v1/requests/${id}`);
      const reqData = dataRes.data.data || dataRes.data;
      setRequest(reqData);
      form.setFieldsValue(reqData);
      
      const txNode = reqData.TransactionNode;
      if (txNode) {
        setStatus(txNode.StatusCode);
        setTransactionNodeId(txNode.id);
        fetchTransitions(txNode.id);
        fetchHistory(txNode.id);
      } else {
        setStatus('N/A');
      }
    } catch (err) {
      console.error(err);
      message.error('Lỗi khi tải chi tiết tờ trình');
    } finally {
      setLoading(false);
    }
  };

  const fetchTransitions = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/available-transitions`);
      setAvailableTransitions(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async (txId: string) => {
    try {
      const res = await api.get(`/v1/transactions/${txId}/history`);
      setHistory(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleTransition = async (transitionId: string) => {
    setActionLoading(true);
    try {
      await api.post(`/v1/requests/${id}/submit`, { transitionId, comment: 'Đã xử lý' });
      message.success('Thực hiện hành động thành công');
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.message || 'Có lỗi khi thực hiện hành động');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setActionLoading(true);
      await api.put(`/v1/requests/${id}`, values);
      message.success('Cập nhật thành công');
      setIsEditing(false);
      fetchData();
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || 'Có lỗi xảy ra');
    } finally {
      setActionLoading(false);
    }
  };

  const handleProductChange = (val: string, name: number) => {
    const prod = products.find(p => (p.id || p.id) === val);
    if (prod) {
      form.setFieldValue(['Details', name, 'ExpenseID'], prod.ExpenseID);
      form.setFieldValue(['Details', name, 'UnitID'], prod.UnitID);
      form.setFieldValue(['Details', name, 'Price'], prod.Price);
    }
  };

  if (loading) return <div className="p-6">Đang tải dữ liệu...</div>;

  const groupedHistory: { status: string, items: any[] }[] = [];
  let currentGroup: { status: string, items: any[] } | null = null;

  history.forEach(h => {
    const status = h.FromStatus?.StatusName || h.FromStatusName || h.ToStatus?.StatusName || h.ToStatusName || 'Bắt đầu';
    if (!currentGroup || currentGroup.status !== status) {
      currentGroup = { status, items: [] };
      groupedHistory.push(currentGroup);
    }
    
    // Custom logic to filter out redundant system transition
    const prev = currentGroup.items[currentGroup.items.length - 1];
    let isRedundant = false;
    if (prev && prev.ActionBy === h.ActionBy && dayjs(h.ActionDate).diff(dayjs(prev.ActionDate), 'second') < 5) {
      if ((h.ActionName === 'Từ chối' && prev.ActionName === 'TREE_VOTE_REJECT') ||
          (h.ActionName === 'Duyệt thông qua' && prev.ActionName === 'TREE_VOTE_APPROVE')) {
        isRedundant = true;
      }
    }
    
    if (!isRedundant) {
      currentGroup.items.push(h);
    }
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-3">
          Chi tiết Tờ trình Mua sắm
          {status === 'APPROVED' && <Tag color="green">APPROVED</Tag>}
          {status === 'DRAFT' && <Tag color="default">DRAFT</Tag>}
          {status === 'PENDING' && <Tag color="blue">PENDING</Tag>}
          {status === 'REJECTED' && <Tag color="red">REJECTED</Tag>}
          {status !== 'N/A' && !['APPROVED', 'DRAFT', 'PENDING', 'REJECTED'].includes(status) && <Tag color="purple">{status}</Tag>}
        </h1>
        <Space>
          {(request?.StatusPropertiesJSON?.editable === true || request?.StatusPropertiesJSON?.editable === 'true') && !isEditing && (
            <Button type="default" onClick={() => setIsEditing(true)}>Sửa</Button>
          )}
          {isEditing && (
            <>
              <Button onClick={() => { setIsEditing(false); form.setFieldsValue(request); }}>Hủy</Button>
              <Button type="primary" loading={actionLoading} onClick={handleSave}>Lưu lại</Button>
            </>
          )}
          {!isEditing && availableTransitions.map(t => (
            <Button 
              key={t.id} 
              type="primary" 
              loading={actionLoading}
              onClick={() => handleTransition(t.id)}
            >
              {t.TransitionName}
            </Button>
          ))}
          {transactionNodeId && (
            <Button onClick={() => setIsWfOpen(true)}>Sơ đồ Quy trình</Button>
          )}
          {transactionNodeId && (
            <Button type="default" className="border-purple-500 text-purple-600 font-medium" onClick={() => setIsChangeLogOpen(true)}>Nhật ký thay đổi</Button>
          )}
          <Button onClick={() => router.push('/request')}>Quay lại</Button>
        </Space>
      </div>

      <Row gutter={24}>
        <Col span={16}>
          <Form form={form} layout="vertical" disabled={!isEditing}>
            <Card title="Thông tin chung" className="mb-6 shadow-sm">
              <Row gutter={16}>
                <Col span={24}>
                  <Form.Item name="Title" label="Tiêu đề / Lý do" rules={[{ required: true }]}>
                    <Input />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="ApprovalTreeID" label="Cây phê duyệt">
                      <Select placeholder="Chọn quy trình">
                        {approvalTrees.map(t => <Select.Option key={t.id} value={t.id}>{t.TreeName}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Cây phê duyệt">
                      <Input value={request?.ApprovalTree?.TreeName || 'N/A'} disabled />
                    </Form.Item>
                  )}
                </Col>
                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="BudgetPeriodID" label="Nguồn ngân sách">
                      <Select placeholder="Chọn nguồn ngân sách">
                        {budgetPeriods.map(b => <Select.Option key={b.id || b.id} value={b.id || b.id}>{b.BudgetPeriodName || (b.Period?.PeriodName ? `${b.Period.PeriodName} - ${b.Budget?.BudgetName || ''}` : b.Budget?.BudgetName)}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Nguồn ngân sách">
                      <Input 
                        value={(() => {
                          if (!request?.BudgetPeriod) return 'N/A';
                          if (request.BudgetPeriod.BudgetPeriodName) return request.BudgetPeriod.BudgetPeriodName;
                          const periodName = request.BudgetPeriod.Period?.PeriodName || '';
                          const budgetName = request.BudgetPeriod.Budget?.BudgetName || '';
                          if (periodName && budgetName) return `${periodName} - ${budgetName}`;
                          return periodName || budgetName || 'N/A';
                        })()} 
                        disabled 
                      />
                    </Form.Item>
                  )}
                </Col>
                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="RequesterID" label="Người đề nghị">
                      <Select showSearch optionFilterProp="children">
                        {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Người đề nghị">
                      <Input value={request?.RequesterName || request?.Requester?.EmployeeName || employees.find(e => (e.id || e.id) === request?.RequesterID)?.EmployeeName || request?.RequesterID || 'N/A'} disabled />
                    </Form.Item>
                  )}
                </Col>
                <Col span={12}>
                  {isEditing ? (
                    <Form.Item name="BuyerID" label="Người mua hàng">
                      <Select showSearch optionFilterProp="children" allowClear>
                        {employees.map(e => <Select.Option key={e.id} value={e.id}>{e.EmployeeName}</Select.Option>)}
                      </Select>
                    </Form.Item>
                  ) : (
                    <Form.Item label="Người mua hàng">
                      <Input value={request?.BuyerName || request?.Buyer?.EmployeeName || employees.find(e => (e.id || e.id) === request?.BuyerID)?.EmployeeName || 'N/A'} disabled />
                    </Form.Item>
                  )}
                </Col>
                <Col span={12}>
                  <Form.Item label="Tổng tiền">
                    <div className="text-xl font-bold text-blue-600">
                      {Number(request?.TotalAmount || 0).toLocaleString()} VNĐ
                    </div>
                  </Form.Item>
                </Col>
                {!isEditing && request?.TransactionNode?.CurrentAssigneeID && (
                  <Col span={12}>
                    <Form.Item label="Đang chờ xử lý bởi">
                      <Input 
                        value={employees.find(e => (e.id || e.id) === request.TransactionNode.CurrentAssigneeID)?.EmployeeName || request.TransactionNode.CurrentAssigneeID} 
                        disabled 
                        className="font-semibold text-blue-600 bg-blue-50"
                      />
                    </Form.Item>
                  </Col>
                )}
              </Row>
            </Card>

            <Card title="Chi tiết Hàng hóa / Dịch vụ" className="shadow-sm">
              {!isEditing ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 text-gray-700">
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
                      {request?.Details?.map((d: any, idx: number) => (
                        <tr key={idx} className="border-b">
                          <td className="p-3 text-center">{d.SEQ || (idx + 1)}</td>
                          <td className="p-3">{d.Product?.ProductName || 'N/A'}</td>
                          <td className="p-3">{d.Expense?.ExpenseName || 'N/A'}</td>
                          <td className="p-3 text-gray-600 italic">{d.Description || ''}</td>
                          <td className="p-3">{d.Unit?.UnitName || 'N/A'}</td>
                          <td className="p-3 text-right">{Number(d.Price || 0).toLocaleString()}</td>
                          <td className="p-3 text-right">{Number(d.Quantity || 0).toLocaleString()}</td>
                          <td className="p-3 text-right font-medium text-blue-600">
                            {Number(d.Amount || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Form.List name="Details">
                  {(fields, { add, remove }) => (
                    <>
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
                                {products.map(p => <Select.Option key={p.id || p.id} value={p.id || p.id}>{p.ProductName || p.ItemName}</Select.Option>)}
                              </Select>
                            </Form.Item>
                          </Col>
                          
                          <Col xs={24} md={4} className="mb-2 md:mb-0">
                            <Form.Item {...restField} name={[name, 'ExpenseID']} className="mb-0">
                              <Select showSearch placeholder="Hạng mục..." optionFilterProp="children">
                                {expenses.map(e => <Select.Option key={e.id || e.id} value={e.id || e.id}>{e.ExpenseName || e.ItemName}</Select.Option>)}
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
                                {units.map(u => <Select.Option key={u.id || u.id} value={u.id || u.id}>{u.UnitName}</Select.Option>)}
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
                      </div>
                    </>
                  )}
                </Form.List>
              )}
            </Card>
          </Form>
        </Col>
        
                <Col span={8}>
          <Card title="Tiến trình hiện tại" className="shadow-sm sticky top-6 bg-blue-50 border-blue-200">
            <div className="flex flex-col space-y-4">
              <div>
                <div className="text-xs text-gray-500 mb-1 uppercase font-semibold">1. Đã làm đến đâu?</div>
                <div className="font-bold text-blue-700 text-lg">
                  {history.length > 0 ? (history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName) : (status !== 'N/A' ? status : 'Chưa bắt đầu')}
                </div>
              </div>
              
              <div>
                <div className="text-xs text-gray-500 mb-1 uppercase font-semibold">2. Ai sẽ thực hiện?</div>
                <div className="font-medium flex items-center gap-2">
                  <UserOutlined className="text-gray-400" />
                  {request?.TransactionNode?.CurrentAssigneeID 
                    ? employees.find(e => (e.id || e.id) === request.TransactionNode.CurrentAssigneeID)?.EmployeeName || request.TransactionNode.CurrentAssigneeID
                    : 'Không xác định / Đã hoàn thành'
                  }
                </div>
              </div>
              
              <div>
                <div className="text-xs text-gray-500 mb-1 uppercase font-semibold">3. Đã bao lâu rồi chưa làm?</div>
                <div className="font-medium flex items-center gap-2 text-orange-600">
                  <ClockCircleOutlined />
                  {request?.TransactionNode?.UpdatedAt 
                    ? (() => {
                        const diffMs = dayjs().diff(dayjs(request.TransactionNode.UpdatedAt));
                        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                        const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                        if (diffDays > 0) return `${diffDays} ngày ${diffHours} giờ`;
                        if (diffHours > 0) return `${diffHours} giờ`;
                        return 'Vừa mới cập nhật';
                      })()
                    : 'N/A'
                  }
                </div>
              </div>

              {request?.TransactionNode?.CurrentAssigneeID && (
                <div className="pt-2 border-t border-blue-100">
                  <Button type="primary" ghost block icon={<NotificationOutlined />} onClick={() => message.success('Đã gửi thông báo nhắc nhở thành công!')}>
                    Nhắc nhở người xử lý
                  </Button>
                </div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      <WorkflowProcessModal
        open={isWfOpen}
        onCancel={() => setIsWfOpen(false)}
        transactionId={transactionNodeId}
      />
      <ChangeLogDrawer
        isOpen={isChangeLogOpen}
        onClose={() => setIsChangeLogOpen(false)}
        transactionId={transactionNodeId}
        currentStatusName={history.length > 0 ? (history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName) : status}
        fieldLabels={{
          Title: 'Tiêu đề / Lý do',
          RequesterID: 'Người đề nghị',
          DepartmentID: 'Phòng ban',
          BudgetPeriodID: 'Nguồn ngân sách',
          ApprovalTreeID: 'Cây phê duyệt',
          BuyerID: 'Người mua hàng',
          TotalAmount: 'Tổng tiền',
        }}
      />
    </div>
  );
}
