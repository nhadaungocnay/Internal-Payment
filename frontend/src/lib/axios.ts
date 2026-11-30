import axios from 'axios';
import { useAuthStore } from '@/store/useAuthStore';

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002',
  timeout: 10000,
});

apiClient.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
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

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const refreshToken = localStorage.getItem('refresh_token');
  if (!refreshToken) return null;
  try {
    const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
    const res = await axios.post(`${baseURL}/auth/refresh`, {
      refresh_token: refreshToken,
    });
    const newAccess = res.data?.access_token;
    const newRefresh = res.data?.refresh_token;
    if (newAccess) {
      localStorage.setItem('access_token', newAccess);
      if (newRefresh) localStorage.setItem('refresh_token', newRefresh);
      return newAccess;
    }
    return null;
  } catch {
    return null;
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
      const newToken = await refreshPromise;
      if (newToken) {
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return apiClient(originalRequest);
      }
      if (typeof window !== 'undefined') {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        window.location.href = '/login';
      }
    }
    // TASK-284: handle EMPLOYEE_REQUIRED 403
    const code = error.response?.data?.code || error.response?.data?.message;
    const codes = ['EMPLOYEE_REQUIRED', 'EMPLOYEE_REQUIRED_ON_WRITE', 'EMPLOYEE_INACTIVE'];
    if (error.response?.status === 403 && codes.some((c) => String(code).includes(c))) {
      if (typeof window !== 'undefined') {
        let roles: string[] = useAuthStore.getState().user?.roles || [];
        if (roles.length === 0) {
          const raw = localStorage.getItem('user');
          try { roles = JSON.parse(raw || '{}')?.roles || []; } catch {}
        }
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
