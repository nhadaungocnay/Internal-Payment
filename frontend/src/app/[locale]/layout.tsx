import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import "../globals.css";
import { AntdRegistry } from '@ant-design/nextjs-registry';
import AntdConfigProvider from '@/components/common/AntdConfigProvider';

const inter = Inter({ subsets: ["latin"] });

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
    <html lang={locale}>
      <body className={inter.className}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AntdRegistry>
            <AntdConfigProvider>
              {children}
            </AntdConfigProvider>
          </AntdRegistry>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
