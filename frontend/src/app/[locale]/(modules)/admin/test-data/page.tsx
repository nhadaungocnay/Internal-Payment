'use client';

import React, { useState } from 'react';
import { Card, Button, Space, Modal, Typography, Divider } from 'antd';
import { message } from '@/lib/feedback';
import { DatabaseOutlined, DeleteOutlined, ImportOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

const { Title, Paragraph, Text } = Typography;

export default function TestDataManagerPage() {
  const [loading, setLoading] = useState(false);

  const handleImport = async () => {
    setLoading(true);
    try {
      const res = await api.post('/v1/system-config/test-data/import');
      message.success(res.data?.message || 'Nạp dữ liệu mẫu thành công!');
    } catch (e: any) {
      console.error(e);
      message.error(e.response?.data?.message || 'Có lỗi xảy ra khi nạp dữ liệu mẫu');
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    Modal.confirm({
      title: 'Bạn có chắc chắn muốn xóa sạch toàn bộ dữ liệu phát sinh?',
      icon: <ExclamationCircleOutlined className="text-red-500" />,
      content: (
        <div>
          <Paragraph>
            Hành động này sẽ <Text className="font-bold text-red-500">xóa vĩnh viễn</Text> tất cả các giao dịch kiểm thử bao gồm:
          </Paragraph>
          <ul>
            <li>Hồ sơ Tờ trình (Request) & Chi tiết</li>
            <li>Phiếu Tạm ứng (Advance) & Thanh toán (Payment)</li>
            <li>Lịch sử và nhật ký ngân sách (Budget Ledger, transfers, changes)</li>
            <li>Danh mục master data (Phòng ban, Nhân viên, Hàng hóa, Chi phí)</li>
          </ul>
          <Paragraph className="mt-2 font-semibold">
            Tài khoản quản trị hệ thống và cấu hình tham số sẽ không bị ảnh hưởng.
          </Paragraph>
        </div>
      ),
      okText: 'Xóa ngay',
      okType: 'danger',
      cancelText: 'Hủy bỏ',
      onOk: async () => {
        setLoading(true);
        try {
          const res = await api.post('/v1/system-config/test-data/clear');
          message.success(res.data?.message || 'Đã xóa sạch dữ liệu test thành công!');
        } catch (e: any) {
          console.error(e);
          message.error(e.response?.data?.message || 'Có lỗi xảy ra khi dọn dẹp dữ liệu');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <Title level={2}>Trình Quản lý Dữ liệu Mẫu (Test Data Manager)</Title>
        <Paragraph className="text-gray-500">
          Công cụ quản trị giúp các lập trình viên và kiểm thử viên thiết lập nhanh môi trường chạy thử và dọn dẹp hệ thống.
        </Paragraph>
      </div>

      <Divider />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
        <Card 
          title={
            <Space>
              <ImportOutlined className="text-blue-500" />
              <span>Nạp Dữ liệu Mẫu (Sample Import)</span>
            </Space>
          }
          className="shadow-sm hover:shadow transition-shadow"
        >
          <Paragraph>
            Tự động tạo mới một bộ dữ liệu hoàn chỉnh để phục vụ kiểm thử đầy đủ các luồng nghiệp vụ của hệ thống:
          </Paragraph>
          <ul className="list-disc pl-5 mb-4 text-xs text-gray-500 space-y-1">
            <li>Các phòng ban: IT, Kế toán, Nhân sự</li>
            <li>Các nhân viên kiểm thử mặc định đóng vai người duyệt và người tạo</li>
            <li>Danh mục Laptop Dell XPS 13 & Chi phí Laptop tương ứng</li>
            <li>Cơ cấu Ngân sách IT năm 2026 (Số tiền: 500,000,000đ)</li>
            <li>Quy trình phê duyệt Tờ trình 3 bước chuẩn hóa kèm trạng thái màu sắc động</li>
          </ul>
          <Button 
            type="primary" 
            icon={<DatabaseOutlined />} 
            onClick={handleImport}
            loading={loading}
            block
          >
            Nạp dữ liệu mẫu ngay
          </Button>
        </Card>

        <Card 
          title={
            <Space>
              <DeleteOutlined className="text-red-500" />
              <span>Dọn sạch dữ liệu (Clear Data)</span>
            </Space>
          }
          className="shadow-sm hover:shadow transition-shadow border-red-100"
        >
          <Paragraph>
            Xóa bỏ hoàn toàn tất cả dữ liệu phát sinh trong quá trình chạy thử nghiệm để đưa cơ sở dữ liệu về trạng thái sạch:
          </Paragraph>
          <ul className="list-disc pl-5 mb-4 text-xs text-gray-500 space-y-1">
            <li>Xóa sạch toàn bộ giao dịch, tờ trình, phiếu chi, tạm ứng</li>
            <li>Clear sổ cái ngân sách và các đợt phân bổ quỹ</li>
            <li>Dọn dẹp danh mục phòng ban và danh sách nhân viên test</li>
            <li>Giữ lại các cấu hình hệ thống cốt lõi và tài khoản admin</li>
          </ul>
          <Button 
            danger 
            type="primary" 
            icon={<DeleteOutlined />} 
            onClick={handleClear}
            loading={loading}
            block
          >
            Xóa sạch dữ liệu test
          </Button>
        </Card>
      </div>
    </div>
  );
}
