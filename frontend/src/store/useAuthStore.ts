import { create } from 'zustand';

interface AuthState {
  user: any | null;
  isAuthenticated: boolean;
  login: (userData: any) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  login: (userData) => {
    // ttnb#479: tokens live in httpOnly cookies, never localStorage.
    set({ user: userData, isAuthenticated: true });
  },
  logout: () => {
    // ttnb#453: revoke the refresh token server-side and clear the
    // httpOnly cookie; clearing localStorage alone leaves the refresh
    // cookie valid for 7 days.
    try {
      const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
      void fetch(`${baseURL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      }).catch(() => undefined);
    } catch {
      // best-effort: local logout must always proceed
    }
    set({ user: null, isAuthenticated: false });
  },
}));
