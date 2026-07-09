'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, Card, Button, Select, message, Space, InputNumber, Row, Col, Tag, Timeline } from 'antd';
import { useRouter, useParams } from 'next/navigation';
import api from '@/lib/axios';
import dayjs from 'dayjs';
import { WorkflowProcessModal } from '@/components/workflow/WorkflowProcessModal';
import { AuditLogDrawer } from '../components/AuditLogDrawer';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';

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
  const [isAuditOpen, setIsAuditOpen] = useState(false);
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
            <Button onClick={() => setIsAuditOpen(true)}>Lịch sử chỉnh sửa</Button>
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
                {!isEditing && request?.TransactionNode?.CurrentApproverID && (
                  <Col span={12}>
                    <Form.Item label="Đang chờ duyệt bởi">
                      <Input 
                        value={employees.find(e => (e.id || e.id) === request.TransactionNode.CurrentApproverID)?.EmployeeName || request.TransactionNode.CurrentApproverID} 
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
          <Card title="Tiến trình phê duyệt" className="shadow-sm sticky top-6">
            <Timeline
              items={[
                ...groupedHistory.map((group, idx) => ({
                  color: 'blue',
                  children: (
                    <div className="mb-4">
                      <div className="font-bold text-gray-800 bg-gray-100 px-3 py-1 rounded-md inline-block mb-3 border border-gray-200">
                        Giai đoạn: {group.status}
                      </div>
                      <div className="pl-2 border-l-2 border-gray-200 space-y-4">
                      {group.items.map((h, i) => {
                        const isReject = h.ActionName?.toLowerCase().includes('reject') || h.ActionName?.toLowerCase().includes('từ chối');
                        const isApprove = h.ActionName?.toLowerCase().includes('approve') || h.ActionName?.toLowerCase().includes('duyệt');
                        
                        let actionLabel = h.ActionName;
                        if (actionLabel === 'TREE_VOTE_APPROVE') actionLabel = 'Đã duyệt';
                        if (actionLabel === 'TREE_VOTE_REJECT') actionLabel = 'Đã từ chối';

                        return (
                          <div key={i} className="relative">
                            <div className={`absolute -left-[13px] top-1.5 w-2 h-2 rounded-full ${isReject ? 'bg-red-500' : isApprove ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                            <div className="pl-3">
                              <div className="flex items-center justify-between mb-1">
                                <span className={`font-semibold ${isReject ? 'text-red-600' : isApprove ? 'text-green-600' : 'text-gray-700'}`}>
                                  {actionLabel}
                                </span>
                                <span className="text-xs text-gray-400">{dayjs(h.ActionDate).format('HH:mm - DD/MM')}</span>
                              </div>
                              <div className="text-sm text-gray-600 mb-1">
                                Bởi: <span className="font-medium text-gray-800">{h.ActionBy}</span>
                              </div>
                              {h.Comment && h.Comment !== 'Đã xử lý' && (
                                <div className="text-sm italic text-gray-700 bg-yellow-50 p-2 rounded border border-yellow-200 mt-1">
                                  &quot;{h.Comment}&quot;
                                </div>
                              )}
                              {h.Comment === 'Đã xử lý' && (
                                <div className="text-xs italic text-gray-400 mt-1">
                                  &quot;{h.Comment}&quot;
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ),
              })),
              ...(history.length > 0 ? [{
                color: 'blue',
                children: (
                  <div className="font-bold text-blue-800 bg-blue-50 px-3 py-1 rounded-md inline-block border border-blue-200">
                    Trạng thái hiện tại: {history[history.length - 1].ToStatus?.StatusName || history[history.length - 1].ToStatusName}
                  </div>
                )
              }] : [])
            ]}
            />
            {history.length === 0 && <p className="text-gray-500 italic">Chưa có lịch sử</p>}
          </Card>
        </Col>
      </Row>

      <WorkflowProcessModal
        open={isWfOpen}
        onCancel={() => setIsWfOpen(false)}
        transactionId={transactionNodeId}
      />
      <AuditLogDrawer
        isOpen={isAuditOpen}
        onClose={() => setIsAuditOpen(false)}
        transactionId={transactionNodeId}
      />
    </div>
  );
}
