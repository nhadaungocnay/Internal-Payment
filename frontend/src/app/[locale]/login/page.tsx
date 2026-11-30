"use client";
import React, { useState } from 'react';
import { Button, Input, Form } from 'antd';
import { message } from '@/lib/feedback';
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { apiClient } from '@/lib/axios';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const router = useRouter();

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', values);
      
      // Store tokens immediately so apiClient can use them for the next request
      localStorage.setItem('access_token', res.data.access_token);
      if (res.data.refresh_token) {
        localStorage.setItem('refresh_token', res.data.refresh_token);
      }
      
      // Fetch full profile including roles
      const profileRes = await apiClient.get('/auth/me');
      
      login(res.data.access_token, profileRes.data);
      message.success('Login successful');
      router.push('/');
    } catch (error: any) {
      if (!error.response) {
        message.error('Network Error: Cannot connect to server');
      } else if (error.response?.status === 401) {
        message.error('Invalid username or password');
      } else {
        message.error('An error occurred during login');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      <div className="w-1/2 bg-blue-900 hidden md:flex flex-col justify-center items-center text-white p-12">
        <h1 className="text-4xl font-bold mb-4">Internal Payment System</h1>
        <p className="text-lg text-blue-200 text-center">Manage your enterprise budget, workflows, and payments seamlessly.</p>
      </div>
      <div className="w-full md:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h2 className="text-3xl font-bold text-gray-800">Welcome Back</h2>
            <p className="text-gray-500 mt-2">Please sign in to your account</p>
          </div>
          
          <Form
            name="login"
            onFinish={onFinish}
            layout="vertical"
            size="large"
          >
            <Form.Item
              name="username"
              rules={[{ required: true, message: 'Please input your Username!' }]}
            >
              <Input prefix={<UserOutlined />} placeholder="Username" />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: 'Please input your Password!' }]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder="Password" />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" className="w-full bg-blue-600 hover:bg-blue-700" loading={loading}>
                Sign In
              </Button>
            </Form.Item>
          </Form>
        </div>
      </div>
    </div>
  );
}
