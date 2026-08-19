import { useFormatter } from 'next-intl';
import { useAppStore } from '@/store/useAppStore';

/**
 * Detects the browser's local timezone (e.g. 'Asia/Ho_Chi_Minh').
 * Uses native Intl API — no backend call needed.
 */
const BROWSER_TIMEZONE: string =
  typeof window !== 'undefined'
    ? Intl.DateTimeFormat().resolvedOptions().timeZone
    : 'Asia/Ho_Chi_Minh';

/**
 * Custom hook that wraps next-intl useFormatter with the SYSTEM_CURRENCY
 * from global config, so all format calls are DRY and locale-aware.
 * All date/time formatting explicitly uses the browser's local timezone.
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
    return format.dateTime(parsed, {
      dateStyle: 'short',
      timeZone: BROWSER_TIMEZONE,
    });
  };

  const formatDateTime = (date: Date | string): string => {
    const parsed = typeof date === 'string' ? new Date(date) : date;
    return format.dateTime(parsed, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour12: false,
      timeZone: BROWSER_TIMEZONE,
    });
  };

  return { formatCurrency, formatDate, formatDateTime, systemCurrency };
}
