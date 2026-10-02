'use client';

import React, { useState, useEffect } from 'react';
import { Table, Button, Drawer, Form, Input, InputNumber, Switch, Tag, Space, Select } from 'antd';
import { message } from '@/lib/feedback';
import { EditOutlined, EyeOutlined, EyeInvisibleOutlined } from '@ant-design/icons';
import { apiClient } from '@/lib/axios';

export default function MenusClient() {
  const [menus, setMenus] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingMenu, setEditingMenu] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchMenus();
  }, []);

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/menus');
      setMenus(Array.isArray(res.data) ? res.data : (res.data?.data || []));
    } catch (e) {
      console.error(e);
      message.error('Lỗi khi tải danh sách menu');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (menu: any) => {
    setEditingMenu(menu);
    form.setFieldsValue({
      Name: menu.Name,
      Icon: menu.Icon || '',
      Sequence: menu.Sequence || 0,
      Active: menu.Active !== false, // default true
      ParentID: menu.ParentID || null,
    });
    setDrawerVisible(true);
  };

  const handleSave = async (values: any) => {
    setSaving(true);
    try {
      // If ParentID is empty string or "null", save it as null
      const formattedValues = {
        ...values,
        ParentID: (values.ParentID === 'null' || !values.ParentID) ? null : values.ParentID,
      };
      await apiClient.put(`/menus/${editingMenu.id}`, formattedValues);
      message.success('Cập nhật cấu hình Menu thành công');
      setDrawerVisible(false);
      fetchMenus();
    } catch (e: any) {
      console.error(e);
      message.error(e.response?.data?.message || 'Lỗi khi cập nhật menu');
    } finally {
      setSaving(false);
    }
  };

  const menuTree = React.useMemo(() => {
    const buildMenuTree = (list: any[], parentId: string | null = null): any[] => {
      return list
        .filter(item => {
          if (parentId === null) return !item.ParentID;
          return item.ParentID === parentId;
        })
        .sort((a, b) => (a.Sequence || 0) - (b.Sequence || 0))
        .map(item => {
          const children = buildMenuTree(list, item.id);
          return {
            ...item,
            children: children.length > 0 ? children : undefined,
          };
        });
    };
    return buildMenuTree(menus, null);
  }, [menus]);

  const columns = [
    {
      title: 'Tên Menu',
      dataIndex: 'Name',
      key: 'Name',
      render: (text: string) => <strong>{text}</strong>,
    },
    {
      title: 'Đường dẫn (Route)',
      dataIndex: 'RoutePath',
      key: 'RoutePath',
      render: (text: string) => <code className="bg-gray-100 px-1 py-0.5 rounded">{text}</code>,
    },
    {
      title: 'Biểu tượng (Icon)',
      dataIndex: 'Icon',
      key: 'Icon',
      render: (icon: string) => icon ? <Tag color="blue">{icon}</Tag> : <span className="text-gray-400">Mặc định</span>,
    },
    {
      title: 'Thứ tự hiển thị',
      dataIndex: 'Sequence',
      key: 'Sequence',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'Active',
      key: 'Active',
      render: (active: boolean) => {
        const isAct = active !== false;
        return (
          <Tag color={isAct ? 'green' : 'red'} icon={isAct ? <EyeOutlined /> : <EyeInvisibleOutlined />}>
            {isAct ? 'Đang hoạt động' : 'Tạm ẩn'}
          </Tag>
        );
      },
    },
    {
      title: 'Quyền xem mặc định',
      dataIndex: 'RolesAllowed',
      key: 'RolesAllowed',
      render: (roles: string) => {
        if (!roles) return <span className="text-gray-400">Không có</span>;
        return (
          <Space wrap size={[0, 4]}>
            {roles.split(',').map(r => <Tag key={r}>{r}</Tag>)}
          </Space>
        );
      },
    },
    {
      title: 'Hành động',
      key: 'action',
      render: (_: any, record: any) => (
        <Button icon={<EditOutlined />} onClick={() => handleEdit(record)}>
          Chỉnh sửa
        </Button>
      ),
    },
  ];

  return (
    <div>
      <Table 
        columns={columns} 
        dataSource={menuTree} 
        rowKey="id" 
        loading={loading}
        pagination={false}
      />

      <Drawer
        title={`Chỉnh sửa Menu: ${editingMenu?.Name}`}
        placement="right"
        styles={{ wrapper: { width: 400 } }}
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSave}
        >
          <Form.Item
            name="Name"
            label="Tên hiển thị Menu"
            rules={[{ required: true, message: 'Vui lòng nhập tên hiển thị' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            name="ParentID"
            label="Menu cha (Phân cấp)"
          >
            <Select allowClear placeholder="Chọn menu cha (để trống nếu là Menu gốc)">
              <Select.Option value="null">Không có (Menu gốc)</Select.Option>
              {menus
                .filter(m => m.id !== editingMenu?.id && !m.ParentID) // Avoid self-referencing and nested level limit to 2 levels usually
                .map(m => (
                  <Select.Option key={m.id} value={m.id}>{m.Name}</Select.Option>
                ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="Icon"
            label="Tên Icon (Ant Design)"
          >
            <Input placeholder="Ví dụ: SettingOutlined, UserOutlined" />
          </Form.Item>

          <Form.Item
            name="Sequence"
            label="Thứ tự hiển thị"
            rules={[{ required: true, message: 'Vui lòng nhập thứ tự' }]}
          >
            <InputNumber style={{ width: '100%' }} min={0} />
          </Form.Item>

          <Form.Item
            name="Active"
            label="Trạng thái hoạt động"
            valuePropName="checked"
          >
            <Switch checkedChildren="Bật" unCheckedChildren="Tắt" />
          </Form.Item>

          <Form.Item style={{ marginTop: 24 }}>
            <Button type="primary" htmlType="submit" loading={saving} block>
              Lưu thay đổi
            </Button>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}
