'use client';
import React, { useEffect, useState } from 'react';
import { Modal, Card, Spin, Empty } from 'antd';
import { FileOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

interface TransactionType {
  id: string;
  TransactionTypeCode: string;
  TransactionTypeName: string;
}

interface Props {
  open: boolean;
  categoryCode: string;
  onCancel: () => void;
  onSelect: (type: TransactionType) => void;
}

export default function TransactionTypeSelector({ open, categoryCode, onCancel, onSelect }: Props) {
  const [types, setTypes] = useState<TransactionType[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && categoryCode) {
      fetchTypes();
    }
  }, [open, categoryCode]);

  const fetchTypes = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/transaction-types?categoryCode=${categoryCode}`);
      setTypes(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title="Chọn loại giao dịch"
      open={open}
      onCancel={onCancel}
      footer={null}
      width={600}
    >
      <Spin spinning={loading}>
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
          {types.length === 0 && !loading && (
            <div style={{ gridColumn: '1 / -1' }}>
              <Empty description="Chưa có loại giao dịch nào" />
            </div>
          )}
        </div>
      </Spin>
    </Modal>
  );
}
