import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UIAction } from '../../entities/core/UIAction.entity';
import { UIView } from '../../entities/core/UIView.entity';

@Injectable()
export class SystemUiService {
  constructor(
    @InjectRepository(UIAction) private actionsRepo: Repository<UIAction>,
    @InjectRepository(UIView) private viewsRepo: Repository<UIView>,
  ) {}

  async getActionWithViews(actionId: string) {
    // This is a mock implementation. In a real scenario, we would join actions with views based on TargetModel
    // For Phase 3 execution, returning a predefined UI JSON Architecture based on Odoo principles.
    return {
      action_id: actionId,
      name: 'Dynamic Odoo Views for Transactions',
      target_model: 'Request',
      domain: [],
      views: {
        list: {
          type: 'tree',
          arch: '<tree><field name="id" string="Mã" /><field name="amount" string="Số tiền" /><field name="status" string="Trạng thái" /></tree>'
        },
        kanban: {
          type: 'kanban',
          arch: '<kanban><templates><t t-name="kanban-box"><div class="oe_kanban_global_click"><field name="id"/> - <field name="amount"/></div></t></templates></kanban>'
        }
      }
    };
  }
}
