"use client";

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/routing';
import { Select } from 'antd';

const locales = [
  { value: 'vi', label: '🇻🇳 VI' },
  { value: 'en', label: '🇬🇧 EN' },
];

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const handleChange = (nextLocale: string) => {
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <Select
      value={locale}
      onChange={handleChange}
      options={locales}
      size="small"
      style={{ width: 90 }}
      variant="borderless"
      className="text-white [&_.ant-select-selector]:!text-white [&_.ant-select-arrow]:!text-white"
    />
  );
}
