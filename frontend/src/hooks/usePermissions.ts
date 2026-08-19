import { useAuthStore } from '@/store/useAuthStore';

export function usePermissions(modelName: string) {
  const user = useAuthStore((state) => state.user);

  // Default all permissions to false if user is not loaded
  if (!user) {
    return {
      canRead: false,
      canCreate: false,
      canUpdate: false,
      canDelete: false,
    };
  }

  // Admin bypass fallback: if roles include ADMIN, we check if they have configured permissions in DB.
  // Since we want to allow blocking Admin if they disable it in DB (as requested), we check if the model is configured.
  // If the model is not even in permissions, but user is ADMIN, we default to true for safety.
  // But if it is configured in permissions, we follow the DB.
  const hasConfig = user.permissions && Object.prototype.hasOwnProperty.call(user.permissions, modelName);
  
  if (user.roles?.includes('ADMIN') && !hasConfig) {
    return {
      canRead: true,
      canCreate: true,
      canUpdate: true,
      canDelete: true,
    };
  }

  const actions = user.permissions?.[modelName] || [];

  return {
    canRead: actions.includes('read'),
    canCreate: actions.includes('create'),
    canUpdate: actions.includes('update'),
    canDelete: actions.includes('delete'),
  };
}
