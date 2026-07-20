'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Spin, Alert, Button, Result } from 'antd';
import api from '@/lib/axios';

export default function TransactionDispatcherPage() {
  const params = useParams();
  const router = useRouter();
  const code = params?.code as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (code) {
      dispatchTransaction();
    }
  }, [code]);

  const dispatchTransaction = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/v1/transactions/code/${code}`);
      const tx = response.data;

      if (!tx || !tx.TransactionTypeCode || !tx.Payload) {
        throw new Error('Dữ liệu giao dịch không hợp lệ.');
      }

      const payloadId = tx.Payload.id;

      switch (tx.TransactionTypeCode.toUpperCase()) {
        case 'REQ':
          router.replace(`/request/${payloadId}`);
          break;
        case 'ADV':
          router.replace(`/advance-payment/advance/${payloadId}`);
          break;
        case 'PAY':
          router.replace(`/advance-payment/payment/${payloadId}`);
          break;
        default:
          throw new Error(`Loại giao dịch không hỗ trợ: ${tx.TransactionTypeCode}`);
      }
    } catch (err: any) {
      console.error('Failed to dispatch transaction:', err);
      const msg = err.response?.data?.message || err.message || 'Không thể tìm thấy hoặc truy cập giao dịch.';
      setError(msg);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '70vh',
          gap: 16,
        }}
      >
        <Spin size="large" />
        <div style={{ color: '#666', fontSize: 16 }}>
          Đang xác thực và điều phối giao dịch <strong>{code}</strong>...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '40px 20px', maxWidth: 600, margin: '0 auto' }}>
        <Result
          status="error"
          title="Không thể truy cập giao dịch"
          subTitle={error}
          extra={[
            <Button type="primary" key="back" onClick={() => router.push('/request')}>
              Quay lại Danh sách
            </Button>,
            <Button key="retry" onClick={dispatchTransaction}>
              Thử lại
            </Button>,
          ]}
        />
      </div>
    );
  }

  return null;
}
