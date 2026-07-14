import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';

import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowHistory } from '../../../entities/workflow/WorkflowHistory.entity';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance-payment/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/advance-payment/Payment.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { ConditionEvaluatorService } from './condition-evaluator.service';
import { ScriptExecutorService } from './script-executor.service';
import { ApprovalRouterService } from './approval-router.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowExecutorFactory } from '../executors/workflow-executor.factory';
import { WorkflowValidatorFactory } from '../validators/workflow-validator.factory';
import { ApprovalTreeResolverService } from './approval-tree-resolver.service';

@Injectable()
export class WorkflowEngineService {
  private readonly logger = new Logger(WorkflowEngineService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly conditionEvaluator: ConditionEvaluatorService,
    private readonly scriptExecutor: ScriptExecutorService,
    private readonly approvalRouter: ApprovalRouterService,
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly executorFactory: WorkflowExecutorFactory,
    private readonly validatorFactory: WorkflowValidatorFactory,
    private readonly approvalTreeResolver: ApprovalTreeResolverService,
  ) {}

  /**
   * Thực thi thao tác chuyển trạng thái (Transition) cho một chứng từ.
   * Đây là Core Engine của hệ thống Workflow.
   */
  async executeTransition(
    transactionId: string,
    transitionId: string,
    payload: any,
    currentUser: Partial<User>,
  ): Promise<{ success: boolean; nextStatus?: string }> {
    return this.dataSource.transaction(async (manager) => {
      let activeTransitionId: string | null = transitionId;
      let finalStatusCode: string | undefined = undefined;

      let createdByName = 'System';
      const user = await manager.findOne(User, {
        where: { id: currentUser.id || (currentUser as any)['id'] },
      });
      if (user) {
        createdByName = user.Username;
        if (user.EmployeeID) {
          const emp = await manager.findOne(Employee, {
            where: { id: user.EmployeeID },
          });
          if (emp) {
            createdByName = emp.EmployeeName;
          }
        }
      }

      while (activeTransitionId) {
        let needsFollowUp = false;

        const txn = await manager.findOne(Transaction, {
          where: { id: transactionId },
        });
        if (!txn) {
          throw new NotFoundException('Transaction not found');
        }

        let currentStatusId = txn.StatusID;
        if (!currentStatusId && txn.WorkflowID) {
          const wfStatusRepo = manager.getRepository(WorkflowStatus);
          const startStatus =
            (await wfStatusRepo.findOne({
              where: { WorkflowID: txn.WorkflowID, IsInitial: true },
            })) ||
            (await wfStatusRepo.findOne({
              where: { WorkflowID: txn.WorkflowID },
            }));
          if (startStatus) {
            currentStatusId = startStatus.id;
          }
        }

        // [PONYTAIL RULE] P2: Intercept Tree Vote before querying real Transitions
        if (
          activeTransitionId === 'TREE_APPROVE' ||
          activeTransitionId === 'TREE_REJECT'
        ) {
          if (!user || user.EmployeeID !== txn.CurrentApproverID) {
            throw new ForbiddenException(
              'Bạn không phải là người duyệt hiện tại',
            );
          }

          const history = manager.create(WorkflowHistory, {
            TransactionID: transactionId,
            TransitionID: undefined,
            FromStatusID: currentStatusId,
            ToStatusID: currentStatusId,
            TransitionName:
              activeTransitionId === 'TREE_APPROVE'
                ? 'TREE_VOTE_APPROVE'
                : 'TREE_VOTE_REJECT',
            FromStatusName: txn.StatusName,
            ToStatusName: txn.StatusName,
            Comment: payload?.comment || '',
            CreatedBy: createdByName,
          });
          await manager.save(WorkflowHistory, history);

          if (activeTransitionId === 'TREE_REJECT') {
            txn.CurrentApproverID = null as any;
            txn.AssigneeChangedAt = new Date();
            txn.CurrentPriority = 0;
            txn.ApprovalResult = 'REJECTED';
          } else {
            // Approve
            await this.approvalRouter.findNextApprover(txn, manager);
            if (!txn.CurrentApproverID || txn.CurrentApproverID === '') {
              txn.ApprovalResult = 'APPROVED';
            } else {
              // Still in Tree, return directly
              await manager.save(Transaction, txn);
              return { success: true, nextStatus: txn.StatusCode };
            }
          }

          // Follow up after tree vote
          const nextTransitions = await manager.find(WorkflowStatusTransition, {
            where: { FromStatusID: currentStatusId },
          });
          let matchedTransition = null;
          for (const t of nextTransitions) {
            let tProps = t.PropertiesJSON;
            if (typeof tProps === 'string') {
              try {
                tProps = JSON.parse(tProps);
              } catch (e) {
                tProps = {};
              }
            }
            if (
              tProps?.conditions &&
              Object.keys(tProps.conditions).length > 0
            ) {
              const met = await this.conditionEvaluator.evaluate(
                tProps.conditions,
                txn,
                currentUser,
              );
              if (met) {
                matchedTransition = t;
                break;
              }
            }
          }
          if (!matchedTransition) {
            if (activeTransitionId === 'TREE_REJECT') {
              matchedTransition = nextTransitions.find(
                (t) =>
                  t.TransitionName.toLowerCase() === 'từ chối' ||
                  t.TransitionName.toLowerCase() === 'reject',
              );
            } else {
              matchedTransition = nextTransitions.find(
                (t) =>
                  t.TransitionName.toLowerCase() !== 'từ chối' &&
                  t.TransitionName.toLowerCase() !== 'reject',
              );
            }
          }

          if (matchedTransition) {
            activeTransitionId = matchedTransition.id;
          } else {
            await manager.save(Transaction, txn);
            return { success: true, nextStatus: txn.StatusCode };
          }
        }

        const transition: WorkflowStatusTransition | null =
          await manager.findOne(WorkflowStatusTransition, {
            where: {
              id: activeTransitionId,
              FromStatusID: currentStatusId || undefined,
            },
            relations: { FromStatus: true },
          });

        if (!transition) {
          throw new BadRequestException(
            'Invalid transition for current status',
          );
        }
        if (transition.FromStatusID !== currentStatusId) {
          throw new BadRequestException(
            `Cannot execute transition ${activeTransitionId} from status ${currentStatusId}`,
          );
        }

        let properties = transition.PropertiesJSON;
        if (typeof properties === 'string') {
          try {
            properties = JSON.parse(properties);
          } catch (e) {
            properties = {};
          }
        }

        if (properties?.conditions) {
          const met = await this.conditionEvaluator.evaluate(
            properties.conditions,
            txn,
            currentUser,
          );
          if (!met) {
            throw new ForbiddenException(
              'Không thỏa mãn điều kiện chuyển trạng thái (Condition failed)',
            );
          }
        }

        if (properties?.validators && Array.isArray(properties.validators)) {
          for (const v of properties.validators) {
            const valType = v.type || v.ScriptCode || v.code;
            const validator = this.validatorFactory.getValidator(valType);
            if (validator) {
              await validator.validate(manager, txn, payload, { currentUser });
            } else if (v.code && v.code.trim() !== '') {
              const result = await this.scriptExecutor.run(v.code, {
                txn,
                payload,
                user: currentUser,
              });
              if (!result) {
                throw new BadRequestException(
                  v.errorMessage || 'Xác thực không thành công',
                );
              }
            }
          }
        }

        const nextStatus: WorkflowStatus | null = await manager.findOne(
          WorkflowStatus,
          {
            where: { id: transition.ToStatusID },
          },
        );
        if (!nextStatus) {
          throw new Error(`Target status ${transition.ToStatusID} not found`);
        }

        txn.StatusID = nextStatus.id;
        txn.StatusCode = nextStatus.StatusCode;
        txn.StatusName = nextStatus.StatusName;
        await manager.save(Transaction, txn);

        if (
          properties?.postFunctions &&
          Array.isArray(properties.postFunctions)
        ) {
          const sorted = properties.postFunctions.sort(
            (a: any, b: any) => (a.order || 0) - (b.order || 0),
          );
          for (const pf of sorted) {
            const codeToRun = pf.ScriptContent || pf.code;
            if (codeToRun && codeToRun.trim() !== '') {
              await this.scriptExecutor.run(codeToRun, {
                txn,
                payload,
                user: currentUser,
              });
            }
            const pfType = pf.type || pf.code || pf.ScriptCode;
            if (
              [
                'BUDGET_HOLD',
                'BUDGET_COMMIT',
                'BUDGET_CANCEL',
                'BUDGET_ADJUST',
                'BUDGET_TRANSFER',
              ].includes(pfType)
            ) {
              await this.executeBudgetPostFunction(pfType, txn, manager);
            } else if (pfType === 'APPROVAL_TRANSITION') {
              const treeTypeCode =
                pf.ApprovalTreeTypeCode ||
                pf.Params?.ApprovalTreeTypeCode ||
                'DEPARTMENT';
              const tree = await this.approvalTreeResolver.resolveTree(
                txn,
                treeTypeCode,
                manager,
              );
              if (tree) {
                txn.ApprovalTreeID = tree.id;
                txn.ApprovalTreeVersion = tree.Version || 1;
                txn.ApprovalType = tree.ApprovalType || 'ORG';
                txn.ApprovalResult = '';
                txn.CurrentPriority = 0;
                await this.approvalRouter.findNextApprover(txn, manager);
                if (!txn.CurrentApproverID || txn.CurrentApproverID === '') {
                  txn.ApprovalResult = 'APPROVED';
                  needsFollowUp = true;
                }
              } else {
                this.logger.warn(
                  `APPROVAL_TRANSITION: Could not resolve tree type ${treeTypeCode}`,
                );
              }
            } else if (pfType === 'ASSIGN_TO_FIELD') {
              await this.executeAssignToField(pf, txn, manager);
            }
          }
        }

        const history = manager.create(WorkflowHistory, {
          TransactionID: transactionId,
          TransitionID: transition.id,
          FromStatusID: transition.FromStatusID,
          ToStatusID: transition.ToStatusID,
          TransitionName: transition.TransitionName,
          FromStatusName: transition.FromStatus?.StatusName || 'Start',
          ToStatusName: nextStatus.StatusName,
          Comment: payload?.comment || '',
          CreatedBy: createdByName,
        });
        await manager.save(WorkflowHistory, history);

        let nextStatusProps = nextStatus.PropertiesJSON;
        if (typeof nextStatusProps === 'string') {
          try {
            nextStatusProps = JSON.parse(nextStatusProps);
          } catch (e) {
            nextStatusProps = {};
          }
        }

        // Keep backward compatibility for old trees without post functions
        if (nextStatusProps?.['routing.mode'] === 'APPROVAL_TREE') {
          if (
            txn.ApprovalTreeID &&
            (!txn.ApprovalTreeVersion || !txn.ApprovalType)
          ) {
            const tree = await manager.findOne(ApprovalTree, {
              where: { id: txn.ApprovalTreeID },
            });
            if (tree) {
              txn.ApprovalTreeVersion = tree.Version || 1;
              txn.ApprovalType = tree.ApprovalType || 'ORG';
              await manager.save(Transaction, txn);
            }
          }
          await this.approvalRouter.findNextApprover(txn, manager);
        }

        finalStatusCode = nextStatus.StatusCode;

        // Auto follow-up if needsFollowUp was set
        if (needsFollowUp) {
          const followUpTransitions: WorkflowStatusTransition[] =
            await manager.find(WorkflowStatusTransition, {
              where: { FromStatusID: nextStatus.id },
            });
          let autoTransition = null;
          for (const t of followUpTransitions) {
            let tProps = t.PropertiesJSON;
            if (typeof tProps === 'string') {
              try {
                tProps = JSON.parse(tProps);
              } catch (e) {
                tProps = {};
              }
            }
            if (
              tProps?.conditions &&
              Object.keys(tProps.conditions).length > 0
            ) {
              const met = await this.conditionEvaluator.evaluate(
                tProps.conditions,
                txn,
                currentUser,
              );
              if (met) {
                autoTransition = t;
                break;
              }
            }
          }
          if (autoTransition) {
            activeTransitionId = autoTransition.id;
          } else {
            activeTransitionId = null;
          }
        } else {
          activeTransitionId = null;
        }
      }

      return { success: true, nextStatus: finalStatusCode };
    });
  }

  /**
   * Lấy danh sách các Transition khả dụng cho một Transaction.
   * Lọc theo StatusID hiện tại và kiểm tra Conditions.
   */
  async getAvailableTransitions(
    transactionId: string,
    currentUser: Partial<User>,
  ): Promise<WorkflowStatusTransition[]> {
    const txn = await this.dataSource.manager.findOne(Transaction, {
      where: { id: transactionId },
    });

    if (!txn) {
      return [];
    }

    let currentStatusId = txn.StatusID;
    if (!currentStatusId && txn.WorkflowID) {
      const wfStatusRepo =
        this.dataSource.manager.getRepository(WorkflowStatus);
      const startStatus =
        (await wfStatusRepo.findOne({
          where: { WorkflowID: txn.WorkflowID, IsInitial: true },
        })) ||
        (await wfStatusRepo.findOne({ where: { WorkflowID: txn.WorkflowID } }));
      if (startStatus) {
        currentStatusId = startStatus.id;
      }
    }

    if (!currentStatusId) {
      return [];
    }

    // [PONYTAIL RULE] P1: Intercept if Workflow is parked waiting for Approval Tree
    if (txn.CurrentApproverID && txn.CurrentApproverID !== '') {
      const userRepo = this.dataSource.manager.getRepository(User);
      const u = await userRepo.findOne({
        where: { id: currentUser.id || (currentUser as any)['id'] },
      });
      if (u && u.EmployeeID === txn.CurrentApproverID) {
        return [
          {
            id: 'TREE_APPROVE',
            TransitionName: 'Duyệt thông qua',
            FromStatusID: currentStatusId,
          } as any,
          {
            id: 'TREE_REJECT',
            TransitionName: 'Từ chối',
            FromStatusID: currentStatusId,
          } as any,
        ];
      }
      // Khác người duyệt thì không trả về nút nào, chỉ được xem
      return [];
    }

    const transitions = await this.dataSource.manager.find(
      WorkflowStatusTransition,
      {
        where: { FromStatusID: currentStatusId },
      },
    );

    const available: WorkflowStatusTransition[] = [];

    for (const t of transitions) {
      let properties = t.PropertiesJSON;
      if (typeof properties === 'string') {
        try {
          properties = JSON.parse(properties);
        } catch (e) {
          properties = {};
        }
      }

      // Check conditions
      if (properties?.conditions) {
        try {
          const met = await this.conditionEvaluator.evaluate(
            properties.conditions,
            txn,
            currentUser,
          );
          if (met) available.push(t);
        } catch (e) {
          this.logger.warn(
            `Failed to evaluate condition for transition ${t.id}: ${e.message}`,
          );
        }
      } else {
        available.push(t);
      }
    }

    return available;
  }

  private async executeBudgetPostFunction(
    type: string,
    txn: Transaction,
    manager: EntityManager,
  ) {
    this.logger.log(
      `Executing budget post-function: ${type} for txn ${txn.TransactionSEQ}`,
    );
    const executor = this.executorFactory.getExecutor(type);
    if (executor) {
      await executor.execute(manager, txn, null);
    } else {
      this.logger.warn(`No built-in executor found for script code: ${type}`);
    }
  }

  private async executeAssignToField(
    pf: any,
    txn: Transaction,
    manager: EntityManager,
  ) {
    const params = pf.Params || {};
    const sourceEntity = params.sourceEntity;
    const fieldName = params.fieldName;

    let targetId: string | null = null;

    if (sourceEntity === 'Request') {
      const req = await manager.findOne(RequestEntity, {
        where: { TransactionNodeID: txn.id },
      });
      if (req && (req as any)[fieldName]) targetId = (req as any)[fieldName];
    } else if (sourceEntity === 'Advance') {
      const adv = await manager.findOne(AdvanceEntity, {
        where: { TransactionNodeID: txn.id },
      });
      if (adv && (adv as any)[fieldName]) targetId = (adv as any)[fieldName];
    } else if (sourceEntity === 'Payment') {
      const pay = await manager.findOne(PaymentEntity, {
        where: { TransactionNodeID: txn.id },
      });
      if (pay && (pay as any)[fieldName]) targetId = (pay as any)[fieldName];
    } else if (sourceEntity === 'Budget') {
      let periodId: string | null = null;
      const req = await manager.findOne(RequestEntity, {
        where: { TransactionNodeID: txn.id },
      });
      const adv = await manager.findOne(AdvanceEntity, {
        where: { TransactionNodeID: txn.id },
        relations: { Request: true },
      });
      const pay = await manager.findOne(PaymentEntity, {
        where: { TransactionNodeID: txn.id },
        relations: { Request: true },
      });

      if (pay) periodId = pay.Request?.BudgetPeriodID || null;
      else if (adv) periodId = adv.Request?.BudgetPeriodID || null;
      else if (req) periodId = req.BudgetPeriodID;

      if (periodId) {
        const bp = await manager.findOne(BudgetPeriod, {
          where: { id: periodId },
          relations: { Budget: true },
        });
        if (bp && bp.Budget && (bp.Budget as any)[fieldName]) {
          targetId = (bp.Budget as any)[fieldName];
        }
      }
    }

    if (targetId) {
      txn.CurrentAssigneeID = targetId;
      txn.CurrentApproverID = null as any;
      txn.AssigneeChangedAt = new Date();
      await manager.update(Transaction, { id: txn.id }, {
        CurrentAssigneeID: targetId,
        CurrentApproverID: null as any,
        AssigneeChangedAt: txn.AssigneeChangedAt,
      });
      this.logger.log(
        `ASSIGN_TO_FIELD: Assigned ${targetId} from ${sourceEntity}.${fieldName}`,
      );
    } else {
      this.logger.warn(
        `ASSIGN_TO_FIELD: Could not resolve target ID for ${sourceEntity}.${fieldName}`,
      );
    }
  }
}
