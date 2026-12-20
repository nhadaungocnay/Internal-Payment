import axios from 'axios';
import { useAuthStore } from '@/store/useAuthStore';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002',
  timeout: 10000,
  // ttnb#435: refresh token travels only in the httpOnly cookie.
  withCredentials: true,
});

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const m = document.cookie.match(/(?:^|; )csrf_token=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : null;
}

apiClient.interceptors.request.use(
  (config) => {
    // ttnb#479: access token is an httpOnly cookie sent automatically
    // (withCredentials); mutating requests echo the csrf_token cookie.
    const method = (config.method || '').toLowerCase();
    if (['post', 'put', 'patch', 'delete'].includes(method)) {
      const csrf = readCsrfCookie();
      if (csrf) config.headers['x-csrf-token'] = csrf;
    }
    
    // Add Idempotency-Key for modifying requests if not already provided
    if (config.method && ['post', 'put', 'patch'].includes(config.method.toLowerCase())) {
      if (!config.headers['Idempotency-Key']) {
        config.headers['Idempotency-Key'] =
          globalThis.crypto?.randomUUID?.() ??
          `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      }
    }
    
    return config;
  },
  (error) => Promise.reject(error),
);

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
    // ttnb#479: refresh token rotates the access cookie server-side;
    // the browser stores the new cookies automatically.
    await axios.post(`${baseURL}/auth/refresh`, {}, { withCredentials: true });
    return true;
  } catch {
    return false;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const url = String(originalRequest?.url || '');
    const isAuthBypass = url.includes('/auth/login') || url.includes('/auth/refresh');

    if (error.response?.status === 401 && !isAuthBypass && !originalRequest?._retry) {
      originalRequest._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const refreshed = await refreshPromise;
      if (refreshed) {
        return apiClient(originalRequest);
      }
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    // TASK-284: handle EMPLOYEE_REQUIRED 403
    const code = error.response?.data?.code || error.response?.data?.message;
    const codes = ['EMPLOYEE_REQUIRED', 'EMPLOYEE_REQUIRED_ON_WRITE', 'EMPLOYEE_INACTIVE'];
    if (error.response?.status === 403 && codes.some((c) => String(code).includes(c))) {
      if (typeof window !== 'undefined') {
        const roles: string[] = useAuthStore.getState().user?.roles || [];
        const whitelistRead = ['ADMIN', 'CFO'];
        const isWhitelistedRead = roles.some((r) => whitelistRead.includes(r));
        if (isWhitelistedRead) {
          // banner yellow persistent - dispatch event for UI
          window.dispatchEvent(new CustomEvent('employee-required-banner', { detail: { code, message: 'Tài khoản ADMIN chưa gán NV — một số báo cáo theo phòng ban sẽ thiếu' } }));
        } else {
          window.dispatchEvent(new CustomEvent('employee-required-block', { detail: { code } }));
        }
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
