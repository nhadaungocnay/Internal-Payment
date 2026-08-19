import { useLocale } from 'next-intl';
import viVN from 'antd/es/locale/vi_VN';
import enUS from 'antd/es/locale/en_US';
import type { Locale } from 'antd/es/locale';

/**
 * Returns the Ant Design locale object matching the current next-intl locale.
 */
export function useAntdLocale(): Locale {
  const locale = useLocale();
  return locale === 'vi' ? viVN : enUS;
}
