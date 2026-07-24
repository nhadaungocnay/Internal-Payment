"use client";

import { ConfigProvider } from 'antd';
import { useAntdLocale } from '@/hooks/useAntdLocale';

export default function AntdConfigProvider({ children }: { children: React.ReactNode }) {
  const antdLocale = useAntdLocale();

  return (
    <ConfigProvider locale={antdLocale}>
      {children}
    </ConfigProvider>
  );
}
