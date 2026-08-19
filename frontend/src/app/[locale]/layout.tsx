import type { Metadata } from "next";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import "../globals.css";
import { AntdRegistry } from '@ant-design/nextjs-registry';
import AntdConfigProvider from '@/components/common/AntdConfigProvider';
import HtmlLangSetter from '@/components/common/HtmlLangSetter';

export const metadata: Metadata = {
  title: "Internal Payment System",
  description: "Enterprise Internal Payment ERP",
};

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  const messages = await getMessages();

  return (
    <>
      <HtmlLangSetter locale={locale} />
      <NextIntlClientProvider locale={locale} messages={messages} timeZone="Asia/Ho_Chi_Minh">
        <AntdRegistry>
          <AntdConfigProvider>
            {children}
          </AntdConfigProvider>
        </AntdRegistry>
      </NextIntlClientProvider>
    </>
  );
}
