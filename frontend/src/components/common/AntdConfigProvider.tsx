"use client";

import React from 'react';
import { ConfigProvider, App as AntdApp } from 'antd';
import { useAntdLocale } from '@/hooks/useAntdLocale';
import { FeedbackBridge } from '@/lib/feedback';

export default function AntdConfigProvider({ children }: { children: React.ReactNode }) {
  const antdLocale = useAntdLocale();

  return (
    <ConfigProvider
      locale={antdLocale}
      theme={{
        token: {
          colorPrimary: '#2563eb',
          colorInfo: '#2563eb',
          colorLink: '#2563eb',
          colorSuccess: '#10b981',
          colorWarning: '#f59e0b',
          colorError: '#ef4444',
          borderRadius: 8,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
        components: {
          Table: {
            headerBg: '#f8fafc',
            headerColor: '#334155',
            rowHoverBg: '#f1f5f9',
            borderRadius: 8,
          },
          Card: {
            borderRadiusLG: 10,
          },
          Button: {
            borderRadius: 6,
            fontWeight: 500,
          },
          Input: {
            borderRadius: 6,
          },
          Select: {
            borderRadius: 6,
          },
          Modal: {
            borderRadiusLG: 12,
          },
          Tag: {
            borderRadiusSM: 4,
          },
        },
      }}
    >
      <AntdApp>
        <FeedbackBridge />
        {children}
      </AntdApp>
    </ConfigProvider>
  );
}
