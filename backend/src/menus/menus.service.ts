import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppMenu } from '../entities/core/AppMenu.entity';

@Injectable()
export class MenusService {
  constructor(
    @InjectRepository(AppMenu)
    private readonly menuRepo: Repository<AppMenu>,
  ) {}

  async getMyMenus(roles: string[]) {
    const allMenus = await this.menuRepo.find({
      where: { Active: true },
      order: { Sequence: 'ASC' },
    });
    return allMenus.filter((m) => {
      if (!m.RolesAllowed) return false;
      const allowed = m.RolesAllowed.split(',').map((r) => r.trim());
      return allowed.some((r) => roles.includes(r));
    });
  }

  async findAll() {
    return this.menuRepo.find({ order: { Sequence: 'ASC' } });
  }

  async update(id: string, updateData: Partial<AppMenu>): Promise<AppMenu> {
    await this.menuRepo.update(id, updateData);
    return this.menuRepo.findOne({ where: { id } }) as Promise<AppMenu>;
  }
}
