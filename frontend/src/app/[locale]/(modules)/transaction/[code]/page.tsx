'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Spin from 'antd/es/spin';
import Alert from 'antd/es/alert';
import Button from 'antd/es/button';
import Result from 'antd/es/result';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

export default function TransactionDispatcherPage() {
  const params = useParams();
  const router = useRouter();
  const code = params?.code as string;

  const [internalError, setInternalError] = useState<string | null>(null);

  const { data: tx, error: fetchError, isLoading, mutate: retryFetch } = useSWR(
    code ? `/v1/transactions/code/${code}` : null,
    fetcher,
    { revalidateOnFocus: false }
  );

  useEffect(() => {
    if (tx) {
      if (!tx.TransactionTypeCode || !tx.Payload) {
        setInternalError('Dữ liệu giao dịch không hợp lệ.');
        return;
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
          setInternalError(`Loại giao dịch không hỗ trợ: ${tx.TransactionTypeCode}`);
      }
    }
  }, [tx, router]);

  const error = internalError || (fetchError && (fetchError.response?.data?.message || fetchError.message || 'Không thể tìm thấy hoặc truy cập giao dịch.'));

  const dispatchTransaction = () => {
    setInternalError(null);
    retryFetch();
  };

  if (isLoading && !error) {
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
