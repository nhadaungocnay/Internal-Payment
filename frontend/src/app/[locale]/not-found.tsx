'use client';

import React from 'react';
import { Result, Button, Space } from 'antd';
import { HomeOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';

export default function NotFoundPage() {
  const router = useRouter();

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6 bg-slate-50">
      <div className="bg-white p-8 md:p-12 rounded-2xl border border-slate-100 shadow-sm max-w-lg w-full text-center">
        <Result
          status="404"
          title={<span className="text-2xl font-bold text-slate-800 tracking-tight">404 - Không tìm thấy trang</span>}
          subTitle={
            <div className="space-y-1 text-slate-500 text-sm">
              <p>Trang bạn đang tìm kiếm không tồn tại hoặc tính năng đang được phát triển.</p>
              <p className="text-xs text-slate-400">Vui lòng kiểm tra lại đường dẫn hoặc quay về trang chủ.</p>
            </div>
          }
          extra={
            <Space size="middle" className="mt-2">
              <Button icon={<ArrowLeftOutlined />} onClick={() => router.back()}>
                Quay lại
              </Button>
              <Button type="primary" icon={<HomeOutlined />} onClick={() => router.push('/')}>
                Về Trang chủ
              </Button>
            </Space>
          }
        />
      </div>
    </div>
  );
}
