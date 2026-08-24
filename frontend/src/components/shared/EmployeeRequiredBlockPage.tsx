'use client';
import React from 'react';
import { Result, Button } from 'antd';

export function EmployeeRequiredBlockPage({ user, onLogout }: { user: { username?: string; email?: string; Username?: string; Email?: string }; onLogout?: () => void }) {
  const username = user?.username || (user as any)?.Username || 'unknown';
  const email = user?.email || (user as any)?.Email || '';
  const handleLogout = () => {
    if (onLogout) onLogout();
    else {
      localStorage.removeItem('access_token');
      window.location.href = '/login';
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-8">
      <Result
        status="warning"
        title="Chưa có thông tin nhân viên"
        subTitle={`Tài khoản ${username} ${email ? `(${email})` : ''} chưa được gán nhân viên. Vui lòng liên hệ nhân sự để được hỗ trợ.`}
        extra={[
          <Button key="hr" type="primary" href="mailto:hr@company">
            Liên hệ HR
          </Button>,
          <Button key="logout" onClick={handleLogout}>
            Đăng xuất
          </Button>,
        ]}
      />
    </div>
  );
}
export default EmployeeRequiredBlockPage;
