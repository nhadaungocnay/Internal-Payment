'use client';
import React, { useEffect, useState } from 'react';
import Card from 'antd/es/card';
import Table from 'antd/es/table';
import Button from 'antd/es/button';
import Space from 'antd/es/space';
import Modal from 'antd/es/modal';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import message from 'antd/es/message';
import Popconfirm from 'antd/es/popconfirm';
import Tag from 'antd/es/tag';
import Switch from 'antd/es/switch';
import { PlusOutlined, EditOutlined, DeleteOutlined, PartitionOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';
import { usePermissions } from '@/hooks/usePermissions';

const { Option } = Select;

export default function TransactionTypesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [form] = Form.useForm();
  const targetEntity = Form.useWatch('TargetEntity', form);

  const { canCreate, canUpdate, canDelete } = usePermissions('/transaction/types');

  const { data: types = [], isLoading: typesLoading, mutate: mutateTypes, error: typesError } = useSWR<any[]>(
    includeInactive ? '/v1/transaction-types?includeInactive=true' : '/v1/transaction-types',
    fetcher
  );
  const { data: categories = [] } = useSWR<any[]>('/v1/transaction-types/categories', fetcher);
  const { data: workflows = [] } = useSWR<any[]>('/v1/workflows-crud/workflows', (url: string) => fetcher(url).catch(() => []));
  const { data: schemes = [] } = useSWR<any[]>('/v1/notification-schemes', (url: string) => fetcher(url).catch(() => []));

  if (typesError) {
    message.error(typesError.response?.data?.message || 'Lỗi khi tải dữ liệu');
  }

  const loading = typesLoading;

  const handleOpenModal = (record?: any) => {
    if (record) {
      setEditingId(record.id);
      form.setFieldsValue({ ...record, Active: record.Active ?? true });
    } else {
      setEditingId(null);
      form.resetFields();
      form.setFieldsValue({ Active: true });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      if (editingId) {
        await api.patch(`/v1/transaction-types/${editingId}`, values);
        message.success('Cập nhật thành công');
      } else {
        await api.post('/v1/transaction-types', values);
        message.success('Tạo mới thành công');
      }
      setIsModalOpen(false);
      mutateTypes();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Có lỗi xảy ra, vui lòng kiểm tra lại';
      message.error(errorMessage);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/v1/transaction-types/${id}`);
      message.success('Xóa thành công');
      mutateTypes();
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Lỗi khi xóa dữ liệu';
      message.error(errorMessage);
    }
  };

  const columns = [
    {
      title: 'Mã loại',
      dataIndex: 'TransactionTypeCode',
      key: 'TransactionTypeCode',
      width: '15%',
    },
    {
      title: 'Tên loại giao dịch',
      dataIndex: 'TransactionTypeName',
      key: 'TransactionTypeName',
      width: '25%',
    },
    {
      title: 'Nhóm',
      dataIndex: ['Category', 'CategoryName'],
      key: 'CategoryName',
      width: '12%',
    },
    {
      title: 'Workflow',
      dataIndex: 'WorkflowID',
      key: 'WorkflowID',
      width: '15%',
      render: (text: string) => {
        const wf = workflows.find(w => w.id === text);
        return wf ? <Tag color="blue">{wf.WorkflowName}</Tag> : <span className="text-gray-400">Chưa gán</span>;
      }
    },
    {
      title: 'Notification Scheme',
      dataIndex: 'NotificationSchemeID',
      key: 'NotificationSchemeID',
      width: '18%',
      render: (schemeId: string, record: any) => {
        const schemeName = record?.NotificationScheme?.SchemeName || schemes.find((s: any) => s.id === schemeId)?.SchemeName;
        return schemeName ? (
          <Tag color="purple">{schemeName}</Tag>
        ) : (
          <span className="text-gray-400">Mặc định</span>
        );
      }
    },
    {
      title: 'Bảng đích',
      dataIndex: 'TargetEntity',
      key: 'TargetEntity',
      width: '15%',
      render: (text: string) => {
        if (!text) return <span className="text-gray-400">Trống</span>;
        return <Tag color="green">{text}</Tag>;
      }
    },
    {
      title: 'Trạng thái hoạt động',
      dataIndex: 'Active',
      key: 'Active',
      width: '15%',
      render: (val: boolean) =>
        val === false ? (
          <Tag color="default">Ngưng</Tag>
        ) : (
          <Tag color="green">Hoạt động</Tag>
        ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: any, record: any) => (
        <Space size="middle">
          {canUpdate && <Button type="text" icon={<EditOutlined />} onClick={() => handleOpenModal(record)} />}
          {canDelete && (
            <Popconfirm
              title="Bạn có chắc chắn muốn xóa?"
              onConfirm={() => handleDelete(record.id)}
              okText="Có"
              cancelText="Không"
            >
              <Button type="text" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <Card 
        title={<><PartitionOutlined /> Cấu hình Loại Giao dịch</>}
        extra={
          <Space size="middle">
            <Space size="small">
              <span className="text-sm text-gray-600">Hiện cả Ngưng:</span>
              <Switch
                checked={includeInactive}
                onChange={(checked) => setIncludeInactive(checked)}
              />
            </Space>
            {canCreate && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleOpenModal()}
              >
                Tạo mới
              </Button>
            )}
          </Space>
        }
      >
        <Table 
          columns={columns} 
          dataSource={types} 
          rowKey="id" 
          loading={loading}
          pagination={{ pageSize: 10 }}
        />
      </Card>

      <Modal
        title={editingId ? "Sửa Loại Giao dịch" : "Tạo mới Loại Giao dịch"}
        open={isModalOpen}
        onOk={handleSave}
        onCancel={() => setIsModalOpen(false)}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item
            name="TransactionTypeCode"
            label="Mã Loại (Ví dụ: REQ_BUY)"
            rules={[{ required: true, message: 'Vui lòng nhập mã loại' }]}
          >
            <Input />
          </Form.Item>
          
          <Form.Item
            name="TransactionTypeName"
            label="Tên Loại Giao dịch"
            rules={[{ required: true, message: 'Vui lòng nhập tên loại' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            name="CategoryID"
            label="Nhóm Giao dịch"
            rules={[{ required: true, message: 'Vui lòng chọn nhóm' }]}
          >
            <Select placeholder="Chọn nhóm">
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>{cat.CategoryName} ({cat.CategoryCode})</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="WorkflowID"
            label="Quy trình Áp dụng (Workflow)"
            rules={[{ required: true, message: 'Vui lòng chọn quy trình duyệt' }]}
          >
            <Select placeholder="Chọn quy trình">
              {workflows.map(wf => (
                <Option key={wf.id} value={wf.id}>{wf.WorkflowName}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="NotificationSchemeID"
            label="Bộ quy tắc thông báo (Notification Scheme)"
          >
            <Select placeholder="Chọn bộ quy tắc thông báo (hoặc để trống để dùng mặc định)" allowClear>
              {schemes.map((s: any) => (
                <Option key={s.id} value={s.id}>
                  {s.SchemeName} {s.IsDefault ? '(Mặc định hệ thống)' : ''}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="TargetEntity"
            label="Bảng dữ liệu đích (Target Entity)"
            rules={[{ required: true, message: 'Vui lòng chọn bảng dữ liệu đích' }]}
          >
            <Select placeholder="Chọn bảng dữ liệu đích">
              <Option value="Payment">Thanh toán (Payment)</Option>
              <Option value="Payroll">Chi lương (Payroll)</Option>
              <Option value="BudgetTransfer">Chuyển ngân sách (Transfer)</Option>
              <Option value="BudgetChange">Điều chỉnh ngân sách (Change)</Option>
              <Option value="PurchaseRequest">Đề nghị mua hàng (Request)</Option>
              <Option value="PaymentRequest">Thanh toán (PaymentRequest - Legacy)</Option>
              <Option value="AdvancePayment">Tạm ứng (Advanced)</Option>
            </Select>
          </Form.Item>

          {(targetEntity === 'PaymentRequest' || targetEntity === 'Payment') && (
            <div style={{ background: '#f5f5f5', padding: '16px', borderRadius: '8px', marginBottom: '16px', border: '1px solid #e8e8e8' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '12px', color: '#1890ff' }}>Cấu hình luồng Thanh toán</div>
              
              <Form.Item
                name="PaymentBehavior"
                label="Hành vi Thanh toán Kỹ thuật (Payment Behavior)"
                rules={[{ required: true, message: 'Vui lòng chọn hoặc nhập Payment Behavior' }]}
              >
                <Select
                  placeholder="Chọn hoặc nhập hành vi thanh toán (VD: CONTRACT_FROM_REQUEST, CUSTOM...)"
                  allowClear
                  showSearch
                >
                  <Option value="CONTRACT_FROM_REQUEST">CONTRACT_FROM_REQUEST (Thanh toán có hợp đồng từ Tờ trình)</Option>
                  <Option value="ONE_OFF_PURCHASE">ONE_OFF_PURCHASE (Thanh toán mua hàng một lần)</Option>
                  <Option value="DIRECT_EXPENSE">DIRECT_EXPENSE (Chi trực tiếp / Cấn trừ tạm ứng)</Option>
                  <Option value="CONTRACT_DIRECT">CONTRACT_DIRECT (Hợp đồng trực tiếp không qua Request)</Option>
                  <Option value="CUSTOM">CUSTOM (Tùy chỉnh - Dùng luồng chi trực tiếp mặc định)</Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="AllowAdvanceClearing"
                label="Cho phép cấn trừ tạm ứng"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </div>
          )}

          <Form.Item
            name="Active"
            label="Trạng thái hoạt động"
            valuePropName="checked"
            initialValue={true}
          >
            <Switch checkedChildren="Hoạt động" unCheckedChildren="Ngưng" />
          </Form.Item>

          <Form.Item
            name="IncrementSEQ"
            label="Bước nhảy Số thứ tự (Thường là 1)"
            initialValue={1}
            rules={[{ required: true }]}
          >
            <Input type="number" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
