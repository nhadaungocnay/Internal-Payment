'use client';

import React, { Suspense } from 'react';
import { PaymentCreateForm } from '@/features/payment/PaymentCreateForm';

export default function PaymentCreatePage() {
  return (
    <Suspense fallback={<div className="p-6">Đang tải biểu mẫu...</div>}>
      <PaymentCreateForm />
    </Suspense>
  );
}

