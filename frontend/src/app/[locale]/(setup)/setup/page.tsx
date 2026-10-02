"use client";
import React, { useState, useEffect } from 'react';
import { Steps, Button, Form, Input, Card, Typography, Select, Result } from 'antd';
import { message } from '@/lib/feedback';
import { CheckCircleOutlined, SettingOutlined, UserOutlined, MailOutlined, HomeOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { useRouter } from 'next/navigation';

const { Title, Text } = Typography;

export default function SetupWizardPage() {
  const [current, setCurrent] = useState(0);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const router = useRouter();

  // Check if setup is actually needed
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await api.get('/system-setup/status');
        if (!res.data.needsSetup) {
          router.replace('/login');
        } else {
          setChecking(false);
        }
      } catch (error) {
        message.error('Không thể kết nối Backend. Vui lòng kiểm tra lại server.');
      }
    };
    checkStatus();
  }, [router]);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      await api.post('/system-setup/initialize', values);
      message.success('Cài đặt hệ thống thành công!');
      setCurrent(current + 1); // Move to Success Step
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Cài đặt thất bại. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const next = async () => {
    try {
      if (current === 1) {
        await form.validateFields(['companyName', 'defaultCurrency']);
      } else if (current === 2) {
        await form.validateFields(['adminUsername', 'adminPassword', 'adminEmail', 'adminDisplayName']);
      }
      setCurrent(current + 1);
    } catch (error) {
      // validation failed
    }
  };

  const prev = () => {
    setCurrent(current - 1);
  };

  if (checking) return null;

  const steps = [
    {
      title: 'Welcome',
      icon: <HomeOutlined />,
      content: (
        <div className="text-center py-8">
          <Title level={3}>Chào mừng đến với Internal Payment System</Title>
          <Text className="text-lg">
            Hệ thống của bạn chưa được cài đặt. Quá trình thiết lập này sẽ giúp bạn tạo tài khoản quản trị viên và cấu hình các thông số cơ bản.
          </Text>
          <div className="mt-8">
            <Text type="secondary">Nhấn "Tiếp tục" để bắt đầu.</Text>
          </div>
        </div>
      ),
    },
    {
      title: 'Company',
      icon: <SettingOutlined />,
      content: (
        <div className="py-4">
          <Title level={4}>Thông tin Hệ thống</Title>
          <Form.Item
            name="companyName"
            label="Tên Công ty / Tổ chức"
            rules={[{ required: true, message: 'Vui lòng nhập tên công ty' }]}
          >
            <Input placeholder="Ví dụ: Công ty TNHH XYZ" size="large" />
          </Form.Item>
          <Form.Item
            name="defaultCurrency"
            label="Đồng tiền cơ sở mặc định"
            rules={[{ required: true, message: 'Vui lòng chọn loại tiền' }]}
            initialValue="VND"
          >
            <Select size="large">
              <Select.Option value="VND">VND - Việt Nam Đồng</Select.Option>
              <Select.Option value="USD">USD - Đô la Mỹ</Select.Option>
            </Select>
          </Form.Item>
        </div>
      ),
    },
    {
      title: 'Admin',
      icon: <UserOutlined />,
      content: (
        <div className="py-4">
          <Title level={4}>Tài khoản Quản trị viên (Super Admin)</Title>
          <Form.Item
            name="adminUsername"
            label="Tên đăng nhập"
            rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
          >
            <Input size="large" />
          </Form.Item>
          <Form.Item
            name="adminDisplayName"
            label="Tên hiển thị"
            rules={[{ required: true, message: 'Vui lòng nhập tên hiển thị' }]}
          >
            <Input size="large" />
          </Form.Item>
          <Form.Item
            name="adminEmail"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email' },
              { type: 'email', message: 'Email không hợp lệ' }
            ]}
          >
            <Input size="large" />
          </Form.Item>
          <Form.Item
            name="adminPassword"
            label="Mật khẩu"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu phải dài ít nhất 6 ký tự' }
            ]}
          >
            <Input.Password size="large" />
          </Form.Item>
        </div>
      ),
    },
    {
      title: 'SMTP Mail',
      icon: <MailOutlined />,
      content: (
        <div className="py-4">
          <Title level={4}>Cấu hình Máy chủ Gửi thư (Tuỳ chọn)</Title>
          <Text type="secondary" className="block mb-4">Bạn có thể bỏ qua bước này và cấu hình sau trong trang Quản trị.</Text>
          <Form.Item name="smtpHost" label="SMTP Host">
            <Input size="large" placeholder="smtp.gmail.com" />
          </Form.Item>
          <Form.Item name="smtpPort" label="SMTP Port">
            <Input size="large" placeholder="587" />
          </Form.Item>
          <Form.Item name="smtpUser" label="SMTP User (Email)">
            <Input size="large" />
          </Form.Item>
          <Form.Item name="smtpPass" label="SMTP Password">
            <Input.Password size="large" />
          </Form.Item>
        </div>
      ),
    },
    {
      title: 'Done',
      icon: <CheckCircleOutlined />,
      content: (
        <Result
          status="success"
          title="Cài đặt Hoàn tất!"
          subTitle="Hệ thống đã sẵn sàng hoạt động. Bạn có thể đăng nhập bằng tài khoản quản trị viên vừa tạo."
          extra={[
            <Button type="primary" size="large" onClick={() => router.replace('/login')} key="login">
              Đi đến trang Đăng nhập
            </Button>
          ]}
        />
      ),
    }
  ];

  return (
    <Card className="w-full max-w-3xl shadow-xl border-t-4 border-t-blue-600 rounded-lg">
      <div className="mb-8">
        <Steps current={current} items={steps.map(item => ({ key: item.title, title: item.title, icon: item.icon }))} />
      </div>
      <Form layout="vertical" form={form} onFinish={onFinish}>
        <div className="min-h-[300px]">
          {steps.map((step, index) => (
            <div key={step.title} style={{ display: index === current ? 'block' : 'none' }}>
              {step.content}
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-8 pt-4 border-t border-gray-100">
          {current > 0 && current < steps.length - 1 && (
            <Button size="large" onClick={() => prev()}>
              Quay lại
            </Button>
          )}
          {current === 0 && <div />}
          {current < steps.length - 2 && (
            <Button size="large" type="primary" onClick={() => next()}>
              Tiếp tục
            </Button>
          )}
          {current === steps.length - 2 && (
            <Button size="large" type="primary" htmlType="submit" loading={loading}>
              Cài đặt Hệ thống
            </Button>
          )}
        </div>
      </Form>
    </Card>
  );
}
