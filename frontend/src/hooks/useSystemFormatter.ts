import { useFormatter } from 'next-intl';
import { useAppStore } from '@/store/useAppStore';

/**
 * Custom hook that wraps next-intl useFormatter with the SYSTEM_CURRENCY
 * from global config, so all format calls are DRY and locale-aware.
 */
export function useSystemFormatter() {
  const format = useFormatter();
  const systemCurrency = useAppStore((s) => s.systemCurrency);

  const formatCurrency = (value: number) => {
    return format.number(value, {
      style: 'currency',
      currency: systemCurrency,
    });
  };

  const formatDate = (date: Date | string): string => {
    const parsed = typeof date === 'string' ? new Date(date) : date;
    return format.dateTime(parsed, 'short');
  };

  return { formatCurrency, formatDate, systemCurrency };
}
