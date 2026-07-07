import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';
export interface PermissionDefinition {
  model: string;
  action: 'create' | 'read' | 'update' | 'delete';
}
export const Permissions = (...permissions: PermissionDefinition[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
