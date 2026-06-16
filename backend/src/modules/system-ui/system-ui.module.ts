import { Module } from '@nestjs/common';
import { SystemUiController } from './system-ui.controller';
import { SystemUiService } from './system-ui.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UIAction } from '../../entities/core/UIAction.entity';
import { UIView } from '../../entities/core/UIView.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UIAction, UIView])],
  controllers: [SystemUiController],
  providers: [SystemUiService]
})
export class SystemUiModule {}
