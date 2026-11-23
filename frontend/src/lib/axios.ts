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

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const isLoginRequest = String(error.config?.url || '').includes('/auth/login');
      if (typeof window !== 'undefined' && !isLoginRequest) {
        localStorage.removeItem('access_token');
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
