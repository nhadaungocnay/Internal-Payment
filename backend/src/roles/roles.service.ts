import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../entities/core/Role.entity';
import { ModelAccess } from '../entities/core/ModelAccess.entity';
import { AppMenu } from '../entities/core/AppMenu.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(ModelAccess)
    private readonly modelAccessRepo: Repository<ModelAccess>,
    @InjectRepository(AppMenu)
    private readonly menuRepo: Repository<AppMenu>,
  ) {}

  async findAll() {
    return this.roleRepo.find({ order: { CreatedAt: 'ASC' } });
  }

  async getRolePermissions(roleId: string) {
    const models = await this.modelAccessRepo.find({
      where: { RoleID: roleId },
    });

    // Tìm các menu được allow cho role này
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    const menus = await this.menuRepo.find();
    const allowedMenus = menus
      .filter((m) => {
        if (!m.RolesAllowed) return false;
        const allowed = m.RolesAllowed.split(',').map((r) => r.trim());
        return allowed.includes(role?.RoleCode || '');
      })
      .map((m) => m.id);

    return {
      models,
      menus: allowedMenus,
    };
  }

  async updateRolePermissions(roleId: string, payload: any) {
    const role = await this.roleRepo.findOne({ where: { id: roleId } });
    if (!role) throw new Error('Role not found');

    // 1. Cập nhật Model Access
    await this.modelAccessRepo.delete({ RoleID: roleId });
    if (payload.models && payload.models.length > 0) {
      const accesses = payload.models.map((m: any) =>
        this.modelAccessRepo.create({
          RoleID: roleId,
          ModelName: m.ModelName,
          CanRead: m.CanRead,
          CanCreate: m.CanCreate,
          CanUpdate: m.CanUpdate,
          CanDelete: m.CanDelete,
        }),
      );
      await this.modelAccessRepo.save(accesses);
    }

    // 2. Cập nhật Menu (RolesAllowed string in AppMenu)
    const menus = await this.menuRepo.find();
    for (const menu of menus) {
      const allowedRoles = menu.RolesAllowed
        ? menu.RolesAllowed.split(',')
            .map((r) => r.trim())
            .filter(Boolean)
        : [];
      const isSelected = payload.menus && payload.menus.includes(menu.id);

      let changed = false;
      if (isSelected && !allowedRoles.includes(role.RoleCode)) {
        allowedRoles.push(role.RoleCode);
        changed = true;
      } else if (!isSelected && allowedRoles.includes(role.RoleCode)) {
        const index = allowedRoles.indexOf(role.RoleCode);
        allowedRoles.splice(index, 1);
        changed = true;
      }

      if (changed) {
        menu.RolesAllowed = allowedRoles.join(',');
        await this.menuRepo.save(menu);
      }
    }

    // Clear permissions cache to apply new permissions immediately
    UsersService.clearPermissionsCache();
  }
}
