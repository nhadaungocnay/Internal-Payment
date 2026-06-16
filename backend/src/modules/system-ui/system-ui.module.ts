import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SystemUiController } from './system-ui.controller';
import { DynamicModelController } from './dynamic-model.controller';
import { SystemUiService } from './system-ui.service';
import { UIAction } from '../../entities/core/UIAction.entity';
import { UIView } from '../../entities/core/UIView.entity';

@Module({
  imports: [TypeOrmModule.forFeature([UIAction, UIView])],
  controllers: [SystemUiController, DynamicModelController],
  providers: [SystemUiService],
})
export class SystemUiModule {}
