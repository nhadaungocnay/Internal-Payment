import { Logger } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Role } from '../../entities/core/Role.entity';
import { User } from '../../entities/core/User.entity';
import { UserRole } from '../../entities/core/UserRole.entity';
import { StatusCategory } from '../../entities/workflow/StatusCategory.entity';
import { Status } from '../../entities/workflow/Status.entity';
import { WorkflowScriptRegistry } from '../../entities/workflow/WorkflowScriptRegistry.entity';
import { AppMenu } from '../../entities/core/AppMenu.entity';
import { ModelAccess } from '../../entities/core/ModelAccess.entity';
import { SystemConfig } from '../../entities/core/SystemConfig.entity';
import { TransactionType } from '../../entities/transaction/TransactionType.entity';
import { TransactionTypeCategory } from '../../entities/transaction/TransactionTypeCategory.entity';
import { Workflow } from '../../entities/workflow/Workflow.entity';
import { WorkflowStatus } from '../../entities/workflow/WorkflowStatus.entity';
import { WorkflowStatusTransition } from '../../entities/workflow/WorkflowStatusTransition.entity';
import { NotificationEvent } from '../../entities/notification/NotificationEvent.entity';
import { NotificationTemplate } from '../../entities/notification/NotificationTemplate.entity';
import { NotificationScheme } from '../../entities/notification/NotificationScheme.entity';
import { NotificationRule } from '../../entities/notification/NotificationRule.entity';
import { systemMenusData } from './system-menus.data';
import { systemScriptRegistryData } from './system-scripts.data';

// ttnb#483: extracted from SystemSeedService.onApplicationBootstrap
// (AUDIT4-03); imported once by the bootstrap in original order.
export async function seedPaymentTransactionTypes(manager: EntityManager, logger: Logger) {
  // 6. Seed Payment Transaction Types
  let payCat = await manager.findOne(TransactionTypeCategory, {
    where: { CategoryCode: 'PAYMENT' },
  });
  if (!payCat) {
    payCat = manager.create(TransactionTypeCategory, {
      id: 'e0000000-0000-0000-0000-000000000020',
      CategoryCode: 'PAYMENT',
      CategoryName: 'Phân hệ Thanh toán',
    });
    await manager.save(TransactionTypeCategory, payCat);
  }

  const paymentTypes = [
    {
      id: 'ff000000-0000-0000-0000-000000000011',
      TransactionTypeCode: 'PAY_CONTRACT_REQUEST',
      TransactionTypeName: 'Thanh toán Hợp đồng từ Tờ trình (Type 1)',
      CategoryID: payCat.id,
      TargetEntity: 'Payment',
      PaymentBehavior: 'CONTRACT_FROM_REQUEST',
      AllowAdvanceClearing: false,
      Active: true,
    },
    {
      id: 'ff000000-0000-0000-0000-000000000012',
      TransactionTypeCode: 'PAY_PURCHASE_DIRECT',
      TransactionTypeName:
        'Thanh toán Mua hàng đơn lẻ từ Tờ trình (Type 2)',
      CategoryID: payCat.id,
      TargetEntity: 'Payment',
      PaymentBehavior: 'ONE_OFF_PURCHASE',
      AllowAdvanceClearing: false,
      Active: true,
    },
    {
      id: 'ff000000-0000-0000-0000-000000000013',
      TransactionTypeCode: 'PAY_EXPENSE_DIRECT',
      TransactionTypeName:
        'Thanh toán Chi phí trực tiếp không qua Tờ trình (Type 3)',
      CategoryID: payCat.id,
      TargetEntity: 'Payment',
      PaymentBehavior: 'DIRECT_EXPENSE',
      AllowAdvanceClearing: true,
      Active: true,
    },
    {
      id: 'ff000000-0000-0000-0000-000000000014',
      TransactionTypeCode: 'PAY_CONTRACT_DIRECT',
      TransactionTypeName:
        'Thanh toán Hợp đồng trực tiếp không qua Tờ trình (Type 4)',
      CategoryID: payCat.id,
      TargetEntity: 'Payment',
      PaymentBehavior: 'CONTRACT_DIRECT',
      AllowAdvanceClearing: false,
      Active: true,
    },
  ];

  for (const pt of paymentTypes) {
    const exists = await manager.findOne(TransactionType, {
      where: { TransactionTypeCode: pt.TransactionTypeCode },
    });
    if (exists) {
      exists.PaymentBehavior = pt.PaymentBehavior;
      exists.AllowAdvanceClearing = pt.AllowAdvanceClearing;
      exists.Active = pt.Active !== false;
      await manager.save(TransactionType, exists);
    } else {
      const newType = manager.create(TransactionType, {
        id: pt.id,
        TransactionTypeCode: pt.TransactionTypeCode,
        TransactionTypeName: pt.TransactionTypeName,
        CategoryID: pt.CategoryID,
        TargetEntity: pt.TargetEntity,
        PaymentBehavior: pt.PaymentBehavior,
        AllowAdvanceClearing: pt.AllowAdvanceClearing,
        Active: pt.Active,
        CurrentSEQ: 0,
        IncrementSEQ: 1,
      });
      await manager.save(TransactionType, newType);
      logger.log(`Seeded TransactionType ${pt.TransactionTypeCode}`);
    }
  }
}
