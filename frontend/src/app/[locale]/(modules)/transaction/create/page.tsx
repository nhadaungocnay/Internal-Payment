import React from 'react';
import CreateTransactionForm from '@/components/transaction/CreateTransactionForm';

export const metadata = {
  title: 'Tạo Giao Dịch Mới - Hệ Thống Thanh Toán',
};

export default function CreateTransactionPage() {
  return (
    <div style={{ padding: '24px' }}>
      <CreateTransactionForm />
    </div>
  );
}
