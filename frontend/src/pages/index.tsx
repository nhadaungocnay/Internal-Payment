import React from 'react';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useTheme } from '../context/ThemeContext';

export default function Home() {
  const { language } = useTheme();

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-main">
            {language === 'vi' ? 'Chào mừng đến với Cổng thông tin' : 'Welcome to User Portal'}
          </h1>
          <p className="text-text-muted mt-1">
            {language === 'vi' ? 'Dưới đây là một số thành phần UI mẫu đã được cá nhân hóa.' : 'Here are some customized UI components.'}
          </p>
        </div>
        <Button variant="solid">
          <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
          {language === 'vi' ? 'Tạo Phiếu Mới' : 'Create Document'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <h3 className="font-semibold">{language === 'vi' ? 'Tóm tắt Đề nghị' : 'Request Summary'}</h3>
          </CardHeader>
          <CardBody className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <span className="text-sm">Mới tạo</span>
              <Badge status="draft" label="DRAFT" />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Chờ duyệt</span>
              <Badge status="pending" label="PENDING" />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Đã duyệt</span>
              <Badge status="approved" label="APPROVED" />
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Từ chối</span>
              <Badge status="rejected" label="REJECTED" />
            </div>
          </CardBody>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <h3 className="font-semibold">{language === 'vi' ? 'Button Variants' : 'Button Variants'}</h3>
          </CardHeader>
          <CardBody className="flex flex-wrap gap-4 items-center h-full">
            <Button variant="solid">Solid Button</Button>
            <Button variant="outline">Outline Button</Button>
            <Button variant="ghost">Ghost Button</Button>
            <Button variant="danger">Danger Button</Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
