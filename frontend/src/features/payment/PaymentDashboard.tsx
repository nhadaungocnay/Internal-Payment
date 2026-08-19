'use client';

import React from 'react';
import Tabs from 'antd/es/tabs';
import { PaymentProfileTab } from './components/PaymentProfileTab';
import { PaymentListTab } from './components/PaymentListTab';

/**
 * Payment Dashboard (TASK-PAY-UI). Two tabs for the Accountant:
 *  - Tab 1 (Hồ sơ Hợp đồng): PaymentProfile master view per requirement §4.
 *  - Tab 2 (Đề nghị thanh toán): aggregated list of all 4 Payment types.
 */
export function PaymentDashboard() {
  return (
    <div className="p-6">
      <Tabs
        defaultActiveKey="payments"
        items={[
          {
            key: 'profiles',
            label: 'Hồ sơ Hợp đồng (Master)',
            children: <PaymentProfileTab />,
          },
          {
            key: 'payments',
            label: 'Đề nghị thanh toán',
            children: <PaymentListTab />,
          },
        ]}
      />
    </div>
  );
}