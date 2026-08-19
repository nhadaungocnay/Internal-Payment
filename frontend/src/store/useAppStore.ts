import { create } from 'zustand';
import { apiClient } from '@/lib/axios';

interface AppState {
  systemCurrency: string;
  isLoadingCurrency: boolean;
  fetchSystemCurrency: () => Promise<void>;
}

export const useAppStore = create<AppState>((set) => ({
  systemCurrency: 'VND',
  isLoadingCurrency: false,
  fetchSystemCurrency: async () => {
    set({ isLoadingCurrency: true });
    try {
      const { data } = await apiClient.get('/system-config/public');
      set({ systemCurrency: data.systemCurrency || 'VND', isLoadingCurrency: false });
    } catch {
      // Default to VND on error
      set({ systemCurrency: 'VND', isLoadingCurrency: false });
    }
  },
}));
