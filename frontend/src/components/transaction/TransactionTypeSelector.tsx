'use client';
import React from 'react';
import Modal from 'antd/es/modal';
import Card from 'antd/es/card';
import Spin from 'antd/es/spin';
import Empty from 'antd/es/empty';
import Alert from 'antd/es/alert';
import { FileOutlined } from '@ant-design/icons';
import useSWR from 'swr';
import { fetcher } from '@/lib/swr-fetcher';

interface TransactionType {
  id: string;
  TransactionTypeCode: string;
  TransactionTypeName: string;
  Active?: boolean;
}

interface Props {
  open: boolean;
  categoryCode: string;
  onCancel: () => void;
  onSelect: (type: TransactionType) => void;
}

export default function TransactionTypeSelector({ open, categoryCode, onCancel, onSelect }: Props) {
  // SWR handles fetching, caching, deduplication, and loading state automatically.
  // Passing null as the key prevents fetching when modal is closed or categoryCode is empty.
  const { data: types = [], isLoading, error } = useSWR<TransactionType[]>(
    open && categoryCode ? `/v1/transaction-types?Active=true&categoryCode=${categoryCode}` : null,
    fetcher
  );

  return (
    <Modal
      title="Chọn loại giao dịch"
      open={open}
      onCancel={onCancel}
      footer={null}
      width={600}
    >
      {error && (
        <Alert
          message="Lỗi lấy dữ liệu"
          description="Không thể tải danh sách loại giao dịch. Vui lòng thử lại sau."
          type="error"
          showIcon
          style={{ marginBottom: '16px' }}
        />
      )}
      
      <Spin spinning={isLoading}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px', marginTop: '16px' }}>
          {types.map(type => (
            <Card
              key={type.id}
              hoverable
              onClick={() => onSelect(type)}
              style={{ textAlign: 'center', borderColor: '#d9d9d9' }}
            >
              <FileOutlined style={{ fontSize: '32px', color: '#1890ff', marginBottom: '8px' }} />
              <div style={{ fontWeight: 500 }}>{type.TransactionTypeName}</div>
              <div style={{ fontSize: '12px', color: '#888' }}>{type.TransactionTypeCode}</div>
            </Card>
          ))}
          {types.length === 0 && !isLoading && !error && (
            <div style={{ gridColumn: '1 / -1' }}>
              <Empty description="Chưa có loại giao dịch nào" />
            </div>
          )}
        </div>
      </Spin>
    </Modal>
  );
}
