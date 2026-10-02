'use client';

import React, { useEffect, useState } from 'react';
import Table from 'antd/es/table';
import Card from 'antd/es/card';
import Button from 'antd/es/button';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Select from 'antd/es/select';
import Space from 'antd/es/space';
import { message } from '@/lib/feedback';
import InputNumber from 'antd/es/input-number';
import Input from 'antd/es/input';
import Popconfirm from 'antd/es/popconfirm';
import Drawer from 'antd/es/drawer';
import DatePicker from 'antd/es/date-picker';
import type { ColumnsType } from 'antd/es/table';
import { PlusOutlined, DeleteOutlined, FilterOutlined } from '@ant-design/icons';
import { ExcelToolbar } from '@/components/common/ExcelToolbar';
import api from '@/lib/axios';
import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

const { Option } = Select;

export default function AllocationListPage() {
  const router = useRouter();
  const { formatCurrency } = useSystemFormatter();
  const [allocations, setAllocations] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [budgets, setBudgets] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [form] = Form.useForm();

  const [editingId, setEditingId] = useState<string | null>(null);

  // Bulk Delete
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // Filter
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterParams, setFilterParams] = useState<any>({});
  const [filterForm] = Form.useForm();

  useEffect(() => {
    fetchData(filterParams);
  }, [filterParams]);

  const fetchData = async (params = filterParams) => {
    try {
      setLoading(true);
      const [allocRes, periodRes, budgetRes, empRes] = await Promise.all([
        api.get('/v1/budgets/periods', { params }),
        api.get('/v1/budgets/master/periods'),
        api.get('/v1/budgets'),
        api.get('/org/employees').catch(() => ({ data: [] }))
      ]);
      setAllocations(allocRes.data);
      setPeriods(periodRes.data);
      setBudgets(budgetRes.data);
      setEmployees(empRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAllocation = async (values: any) => {
    try {
      const payload = {
        ...values,
        BeginDate: values.BeginDate ? values.BeginDate.format('YYYY-MM-DD') : null,
        EndDate: values.EndDate ? values.EndDate.format('YYYY-MM-DD') : null,
      };
      if (editingId) {
        await api.patch(`/v1/budgets/periods/${editingId}`, payload);
      } else {
        await api.post('/v1/budgets/periods', payload);
      }
      message.success(editingId ? 'Cập nhật phân bổ thành công' : 'Cấp phát ngân sách thành công');
      setIsModalOpen(false);
      setEditingId(null);
      fetchData();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Lỗi khi lưu phân bổ ngân sách';
      message.error(errorMessage);
    }
  };

  const handlePeriodChange = (value: string) => {
    if (!editingId) {
      const p = periods.find(x => x.id === value);
      if (p) {
        form.setFieldsValue({ 
          BeginDate: p.BeginDate ? dayjs(p.BeginDate) : null, 
          EndDate: p.EndDate ? dayjs(p.EndDate) : null 
        });
      }
    }
  };

  const handleBudgetChange = (value: string) => {
    if (!editingId) {
      const b = budgets.find(x => x.id === value);
      if (b) {
        form.setFieldsValue({ BudgetManagerID: b.DefaultBudgetManagerID, OverBudgetPolicy: b.DefaultOverBudgetPolicy });
      }
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.post('/v1/budgets/periods/bulk-delete', { ids: selectedRowKeys });
      message.success('Đã xóa các mục đã chọn');
      setSelectedRowKeys([]);
      fetchData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Xóa hàng loạt thất bại';
      message.error(errorMessage);
    }
  };

  const columns: ColumnsType<any> = [
    { 
      title: 'Kỳ Ngân sách', 
      key: 'PeriodID',
      render: (_: any, record: any) => {
        const period = periods.find(p => p.id === record.PeriodID);
        return period ? period.PeriodName : `Kỳ ${record.PeriodID}`;
      }
    },
    { 
      title: 'Quỹ Ngân sách', 
      key: 'BudgetID',
      render: (_: any, record: any) => {
        const budget = budgets.find(b => b.id === record.BudgetID);
        return budget ? budget.BudgetName : `Quỹ ${record.BudgetID}`;
      }
    },
    { title: 'Bắt đầu', dataIndex: 'BeginDate', key: 'BeginDate' },
    { title: 'Kết thúc', dataIndex: 'EndDate', key: 'EndDate' },
    { 
      title: 'Người quản lý', 
      dataIndex: 'BudgetManagerID', 
      key: 'BudgetManagerID',
      render: (val: any) => {
        if (!val) return '';
        const emp = employees.find((e: any) => e.id === val);
        return emp ? `${emp.EmployeeCode} - ${emp.EmployeeName}` : val;
      }
    },
    { 
      title: 'Tiền Cấp phát', 
      dataIndex: 'AllocatedAmount', 
      key: 'AllocatedAmount',
      align: 'right',
      render: (val: any) => formatCurrency(Number(val) || 0)
    },
    { 
      title: 'Điều chỉnh', 
      dataIndex: 'AdjustmentAmount', 
      key: 'AdjustmentAmount',
      align: 'right',
      render: (val: any) => {
        const num = Number(val || 0);
        return <span className={num >= 0 ? "text-green-600" : "text-red-600"}>{num > 0 ? '+' : ''}{formatCurrency(num)}</span>;
      }
    },
    { 
      title: 'Đang Giữ chỗ', 
      dataIndex: 'ReservedAmount', 
      key: 'ReservedAmount',
      align: 'right',
      render: (val: any) => <span className="text-yellow-600">{formatCurrency(Number(val) || 0)}</span>
    },
    { 
      title: 'Cần thanh toán', 
      dataIndex: 'PayableAmount', 
      key: 'PayableAmount',
      align: 'right',
      render: (val: any) => <span className="text-orange-600">{formatCurrency(Number(val) || 0)}</span>
    },
    { 
      title: 'Tạm ứng', 
      dataIndex: 'AdvancedAmount', 
      key: 'AdvancedAmount',
      align: 'right',
      render: (val: any) => <span className="text-purple-600">{formatCurrency(Number(val) || 0)}</span>
    },
    { 
      title: 'Đã Chi', 
      dataIndex: 'CommittedAmount', 
      key: 'CommittedAmount',
      align: 'right',
      render: (val: any) => <span className="text-red-600">{formatCurrency(Number(val) || 0)}</span>
    },
    { 
      title: 'Khả dụng', 
      key: 'Available',
      align: 'right',
      render: (_: any, record: any) => {
        const available =
          Number(record.AllocatedAmount) +
          Number(record.AdjustmentAmount || 0) -
          Number(record.ReservedAmount || 0) -
          Number(record.PayableAmount || 0) -
          Number(record.AdvancedAmount || 0) -
          Number(record.CommittedAmount || 0);
        return <strong className="text-blue-600">{formatCurrency(available)}</strong>;
      }
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-semibold mb-0">Phân bổ Ngân sách</h1>
        <Space>
          <Input.Search 
            placeholder="Tìm kiếm..." 
            onSearch={val => setFilterParams({ ...filterParams, search: val })} 
            allowClear 
            style={{ width: 250 }}
          />
          <Button icon={<FilterOutlined />} onClick={() => setIsFilterOpen(true)}>Lọc</Button>
          <ExcelToolbar model="budget-period" onImportSuccess={fetchData} />
          {selectedRowKeys.length > 0 && (
            <Popconfirm title={`Bạn có chắc muốn xóa ${selectedRowKeys.length} mục đã chọn?`} onConfirm={handleBulkDelete}>
              <Button danger icon={<DeleteOutlined />}>Xóa đã chọn</Button>
            </Popconfirm>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setEditingId(null); setIsModalOpen(true); }}>
            Cấp phát Ngân sách
          </Button>
        </Space>
      </div>

      <Card className="shadow-sm">
        <Table 
          columns={columns} 
          dataSource={allocations} 
          rowKey="id" 
          loading={loading}
          rowSelection={{ selectedRowKeys, onChange: setSelectedRowKeys }}
          components={{
            header: {
              cell: (props: any) => (
                <th
                  {...props}
                  style={{
                    background: '#F9FAFB',
                    color: '#4B5563',
                    padding: '14px 16px',
                    fontWeight: 600,
                    borderBottom: '1px solid #F3F4F6',
                  }}
                />
              ),
            },
          }}
          onRow={(record) => ({
            onClick: () => router.push(`/budget/allocation/${record.id}`),
            className: 'cursor-pointer hover:bg-gray-50'
          })}
        />
      </Card>

      <Modal 
        title={editingId ? "Cập nhật phân bổ" : "Cấp phát Ngân sách theo Kỳ"} 
        open={isModalOpen} 
        onCancel={() => { setIsModalOpen(false); setEditingId(null); }} 
        onOk={() => form.submit()}
      >
        <Form form={form} layout="vertical" onFinish={handleSaveAllocation}>
          <Form.Item name="PeriodID" label="Chọn Kỳ Ngân sách" rules={[{ required: true }]}>
            <Select placeholder="-- Chọn Kỳ --" onChange={handlePeriodChange}>
              {periods.map(p => (
                <Option key={p.id} value={p.id}>{p.PeriodName}</Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item name="BudgetID" label="Chọn Quỹ Ngân sách" rules={[{ required: true }]}>
            <Select placeholder="-- Chọn Quỹ --" onChange={handleBudgetChange}>
              {budgets.map(b => (
                <Option key={b.id} value={b.id}>{b.BudgetName} ({b.BudgetCode})</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="AllocatedAmount" label="Số tiền cấp phát (VNĐ)" rules={[{ required: true }]}>
            <InputNumber 
              className="w-full"
              style={{ width: '100%' }}
              formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={value => value?.replace(/\$\s?|(,*)/g, '') as any}
            />
          </Form.Item>
          
          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="BeginDate" label="Ngày bắt đầu">
              <DatePicker className="w-full" format="YYYY-MM-DD" />
            </Form.Item>
            <Form.Item name="EndDate" label="Ngày kết thúc">
              <DatePicker className="w-full" format="YYYY-MM-DD" />
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="BudgetManagerID" label="Người quản lý ngân sách" rules={[{ required: true, message: 'Vui lòng chọn người quản lý' }]}>
              <Select placeholder="-- Chọn người quản lý --" allowClear>
                {employees.map((emp: any) => (
                  <Option key={emp.id} value={emp.id}>{emp.EmployeeCode} - {emp.EmployeeName}</Option>
                ))}
              </Select>
            </Form.Item>
            <Form.Item name="OverBudgetPolicy" label="Chính sách vượt ngân sách" rules={[{ required: true, message: 'Vui lòng chọn chính sách' }]}>
              <Select>
                <Option value="HARD_BLOCK">Khoá cứng (Chặn)</Option>
                <Option value="REQUIRE_MANAGER_APPROVAL">Cần quản lý duyệt khi vượt quỹ</Option>
                <Option value="ALWAYS_REQUIRE_APPROVAL">Luôn cần duyệt (kể cả còn quỹ)</Option>
                <Option value="ALLOW_ALL">Cho phép (Chỉ cảnh báo)</Option>
              </Select>
            </Form.Item>
          </div>
        </Form>
      </Modal>

      <Drawer
        title="Lọc Cấp phát Ngân sách"
        placement="right"
        onClose={() => setIsFilterOpen(false)}
        open={isFilterOpen}
        extra={
          <Space>
            <Button onClick={() => { filterForm.resetFields(); setFilterParams({}); setIsFilterOpen(false); }}>Reset</Button>
            <Button type="primary" onClick={() => { 
              const vals = filterForm.getFieldsValue();
              const newParams = {
                ...filterParams,
                ...vals,
                beginDate: vals.dateRange ? vals.dateRange[0].format('YYYY-MM-DD') : undefined,
                endDate: vals.dateRange ? vals.dateRange[1].format('YYYY-MM-DD') : undefined,
              };
              delete newParams.dateRange;
              setFilterParams(newParams); 
              setIsFilterOpen(false); 
            }}>Áp dụng</Button>
          </Space>
        }
      >
        <Form form={filterForm} layout="vertical">
          <Form.Item name="periodId" label="Kỳ ngân sách">
            <Select allowClear showSearch optionFilterProp="children">
              {periods.map(p => <Option key={p.id} value={p.id}>{p.PeriodName}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="budgetId" label="Quỹ ngân sách">
            <Select allowClear showSearch optionFilterProp="children">
              {budgets.map(b => <Option key={b.id} value={b.id}>{b.BudgetName}</Option>)}
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="Khoảng thời gian hiệu lực">
            <DatePicker.RangePicker className="w-full" />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
