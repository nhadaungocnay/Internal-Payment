import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MenusService } from './menus.service';
import { MenusController } from './menus.controller';
import { AppMenu } from '../entities/core/AppMenu.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AppMenu])],
  providers: [MenusService],
  controllers: [MenusController],
})
export class MenusModule {}
