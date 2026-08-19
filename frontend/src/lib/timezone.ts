import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

let cachedOffset: number | null = null;
let fetchFailed = false;

/**
 * Fetches the system timezone offset from the backend and caches it.
 * Falls back to 0 (UTC) if the config is not found or if the request fails.
 * On auth failure (401), does NOT permanently cache the fallback — retries
 * on the next call so the offset is resolved once the auth token is ready.
 */
async function getTimezoneOffset(): Promise<number> {
  if (cachedOffset !== null) return cachedOffset;

  // If a previous attempt failed, try again (auth token may now be ready)
  if (fetchFailed) {
    fetchFailed = false;
  }

  try {
    const { default: api } = await import('@/lib/axios');
    const res = await api.get('/v1/system-config/TIMEZONE_OFFSET');
    const rawOffset = res.data?.ConfigValue ?? res.data?.value ?? '0';
    cachedOffset = parseInt(rawOffset, 10);
    if (Number.isNaN(cachedOffset)) cachedOffset = 0;
  } catch {
    // Fallback: try without v1/ prefix
    try {
      const { default: api } = await import('@/lib/axios');
      const res = await api.get('/system-config/TIMEZONE_OFFSET');
      const rawOffset = res.data?.ConfigValue ?? res.data?.value ?? '0';
      cachedOffset = parseInt(rawOffset, 10);
      if (Number.isNaN(cachedOffset)) cachedOffset = 0;
    } catch {
      fetchFailed = true;
      return 0; // Don't cache the fallback — allow retry
    }
  }

  return cachedOffset;
}

/**
 * Pre-fetches the timezone offset. Call this early during app initialization.
 */
function prefetchTimezoneOffset(): void {
  getTimezoneOffset().catch(() => {
    // Silently ignore — the lazy initializer handles fallback
  });
}

/**
 * Formats a date string to local time using the system's configured timezone offset.
 * @param dateStr ISO date string from the database (typically UTC)
 * @param format Optional dayjs format string (default: 'HH:mm - DD/MM/YYYY')
 * @returns Formatted date string, or 'N/A' if no date provided
 */
function formatSystemDate(dateStr?: string, format: string = 'HH:mm - DD/MM/YYYY'): string {
  if (!dateStr) return 'N/A';
  const offset = cachedOffset ?? 0;
  return dayjs.utc(dateStr).utcOffset(offset).format(format);
}

/**
 * Calculates the wait time (duration from the reference time until now)
 * using the system's configured timezone offset.
 * @param timeRef ISO date string reference point
 * @param isFinal Whether the transaction is final
 * @returns Human-readable duration string
 */
function calculateSystemWaitTime(timeRef?: string, isFinal: boolean = false): string {
  if (isFinal) return 'Đã kết thúc';
  if (!timeRef) return 'N/A';

  const offset = cachedOffset ?? 0;
  const refDate = dayjs.utc(timeRef).utcOffset(offset);
  const now = dayjs().utcOffset(offset);
  const diffMs = now.diff(refDate);

  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffDays > 0) return `${diffDays} ngày ${diffHours} giờ`;
  if (diffHours > 0) return `${diffHours} giờ ${diffMinutes} phút`;
  if (diffMinutes > 0) return `${diffMinutes} phút`;
  return 'Vừa mới cập nhật';
}

export {
  getTimezoneOffset,
  prefetchTimezoneOffset,
  formatSystemDate,
  calculateSystemWaitTime,
};
