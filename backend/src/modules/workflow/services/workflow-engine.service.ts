import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  Logger,
  Optional,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import {
  getPessimisticLockOption,
  withSqlServerDeadlockRetry,
} from '../../../utils/db.util';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { ApprovalTree } from '../../../entities/master-data/ApprovalTree.entity';
import { WorkflowStatusTransition } from '../../../entities/workflow/WorkflowStatusTransition.entity';

import { WorkflowStatus } from '../../../entities/workflow/WorkflowStatus.entity';
import { WorkflowHistory } from '../../../entities/workflow/WorkflowHistory.entity';
import { User } from '../../../entities/core/User.entity';
import { Employee } from '../../../entities/master-data/Employee.entity';
import { Request as RequestEntity } from '../../../entities/request/Request.entity';
import { Advance as AdvanceEntity } from '../../../entities/advance/Advance.entity';
import { Payment as PaymentEntity } from '../../../entities/payment/Payment.entity';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { ConditionEvaluatorService } from './condition-evaluator.service';
import { ScriptExecutorService } from './script-executor.service';
import { ApprovalRouterService } from './approval-router.service';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';
import { WorkflowExecutorFactory } from '../executors/workflow-executor.factory';
import { WorkflowValidatorFactory } from '../validators/workflow-validator.factory';
import { ApprovalTreeResolverService } from './approval-tree-resolver.service';
import { FinancialStageHookService } from './financial-stage-hook.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { WorkflowVersionSnapshot } from '../../../entities/workflow/WorkflowVersionSnapshot.entity';

@Injectable()
export class WorkflowEngineService {
  private readonly logger = new Logger(WorkflowEngineService.name);

  // ttnb#475: immutable workflow definition captured at designer save.
  private async loadWorkflowSnapshot(
    manager: EntityManager,
    workflowId?: string | null,
    version?: number | null,
  ): Promise<{
    statusById: Map<string, any>;
    transitions: any[];
  } | null> {
    if (!workflowId || !version) return null;
    const row = await manager.findOne(WorkflowVersionSnapshot, {
      where: { WorkflowID: workflowId, Version: version },
    });
    if (!row) return null;
    let payload: any = (row as any).PayloadJSON;
    if (typeof payload === 'string') {
      try {
        payload = JSON.parse(payload);
      } catch {
        return null;
      }
    }
    if (!payload?.statuses || !payload?.transitions) return null;
    const statusById = new Map<string, any>();
    for (const s of payload.statuses) {
      statusById.set(s.id, {
        ...s,
        Status: {
          StatusCode: s.StatusCode,
          StatusName: s.StatusName,
          Category: s.CategoryCode
            ? { CategoryCode: s.CategoryCode }
            : undefined,
        },
      });
    }
    return { statusById, transitions: payload.transitions };
  }

  constructor(
    private readonly dataSource: DataSource,
    private readonly conditionEvaluator: ConditionEvaluatorService,
    private readonly scriptExecutor: ScriptExecutorService,
    private readonly approvalRouter: ApprovalRouterService,
    private readonly budgetReconcileService: BudgetReconcileService,
    private readonly executorFactory: WorkflowExecutorFactory,
    private readonly validatorFactory: WorkflowValidatorFactory,
    private readonly approvalTreeResolver: ApprovalTreeResolverService,
    @Optional()
    private readonly financialStageHookService?: FinancialStageHookService,
    @Optional()
    private readonly eventEmitter?: EventEmitter2,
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
    // ttnb#474: retry the WHOLE transition on deadlock/lock-timeout.
    // A 1205 victim dooms its transaction, so retrying a single inner
    // statement on the same manager can never succeed; the retry must
    // open a fresh transaction. All money postings are idempotent, so
    // replaying the whole transition converges to exactly one posting.
    // ttnb#478: notifications raised inside the transaction are
    // collected here and flushed only after the transaction commits
    // (and reset on each deadlock-retry attempt).
    const deferredNotifies: Array<{ event: string; payload: any }> = [];
    const deferNotify = (event: string, payload: any) => {
      deferredNotifies.push({ event, payload });
    };
    const result = await withSqlServerDeadlockRetry(() =>
      this.dataSource.transaction(async (manager) => {
        deferredNotifies.length = 0;
      let activeTransitionId: string | null = transitionId;
      let finalStatusCode: string | undefined = undefined;
      // ttnb#455: engine-driven follow-up iterations skip the parked-
      // approver guard below (the initiating user passed it already).
      let isSystemFollowUp = false;
      let snapshotCache: {
        loaded: boolean;
        value: Awaited<ReturnType<WorkflowEngineService['loadWorkflowSnapshot']>>;
      } = { loaded: false, value: null };
      const getSnapshot = async (mgr: EntityManager, tx: Transaction) => {
        if (!snapshotCache.loaded) {
          snapshotCache.value = await this.loadWorkflowSnapshot(
            mgr,
            tx.WorkflowID,
            tx.WorkflowVersion,
          );
          snapshotCache.loaded = true;
        }
        return snapshotCache.value;
      };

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
        const systemFollowUp = isSystemFollowUp;
        isSystemFollowUp = false;
        let needsFollowUp = false;
        let stageExecuted: string[] = [];

        const txn = await manager.findOne(Transaction, {
          where: { id: transactionId },
          ...getPessimisticLockOption(manager),
        });
        if (!txn) {
          throw new BadRequestException(
            `Transaction ${transactionId} not found`,
          );
        }

        const snapshot = await getSnapshot(manager, txn);

        // C-03 Fix (TASK-243): Strict Maker-Checker — block self-approval if current actor created the transaction
        // Note: Transaction.CreatedBy represents the creator's UserID (not RequesterID/EmployeeID)
        const currentUserId = user?.id || currentUser?.id;
        if (
          txn.CreatedBy &&
          currentUserId &&
          txn.CreatedBy === currentUserId &&
          (activeTransitionId.includes('APPROVE') ||
            activeTransitionId === 'TREE_APPROVE')
        ) {
          throw new ForbiddenException(
            'Không thể tự duyệt yêu cầu do chính mình tạo',
          );
        }

        // C-02 Fix: Protect all transitions if an approver is currently assigned
        if (
          !systemFollowUp &&
          ((txn.CurrentApproverID && txn.CurrentApproverID !== '') ||
            (txn.AdditionalApprovers && txn.AdditionalApprovers.length > 0))
        ) {
          const approvers = [
            txn.CurrentApproverID,
            ...(txn.AdditionalApprovers || []),
          ].filter((id) => id && id !== '');
          if (
            !user ||
            (!approvers.includes(user.EmployeeID) &&
              !approvers.includes(user.id))
          ) {
            throw new ForbiddenException(
              'Bạn không phải là người duyệt hiện tại của tờ trình này',
            );
          }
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
          // ttnb#406 (FIX-01): synthetic tree votes are only valid while the
          // transaction is parked awaiting an approver. Without a parked
          // approver there is nothing to vote on — fail closed instead of
          // letting any authenticated user self-activate approval.
          const parkedApprovers = [
            txn.CurrentApproverID,
            ...((txn.AdditionalApprovers as any) || []),
          ].filter((v) => !!v && v !== '');
          if (parkedApprovers.length === 0) {
            throw new ForbiddenException(
              'Giao dịch chưa được giao cho người duyệt nào',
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
            Comment:
            (payload?.comment || '') +
            (stageExecuted.length > 0
              ? ` [stage: ${stageExecuted.join(',')}]`
              : ''),
            CreatedBy: createdByName,
          });
          await manager.save(WorkflowHistory, history);

          if (activeTransitionId === 'TREE_REJECT') {
            txn.CurrentApproverID = null as any;
            txn.AdditionalApprovers = null as any;
            txn.AssigneeChangedAt = new Date();
            txn.CurrentPriority = 0;
            txn.ApprovalResult = 'REJECTED';
          } else {
            // Approve
            const tree = await manager.findOne(ApprovalTree, {
              where: { id: txn.ApprovalTreeID },
            });
            const approvalType =
              txn.ApprovalType || tree?.ApprovalType || 'ORG';

            if (approvalType === 'ANY') {
              txn.CurrentApproverID = null as any;
              txn.AdditionalApprovers = null as any;
              txn.ApprovalResult = 'APPROVED';
            } else if (approvalType === 'VOTE') {
              const threshold = tree?.VoteThreshold || 0;
              const histories = await manager.find(WorkflowHistory, {
                where: {
                  TransactionID: transactionId,
                  FromStatusID: currentStatusId,
                },
              });
              // ttnb#422: distinct voters only; quorum from park-time
              // snapshot when present, never from history length.
              const voterNames = new Set(
                histories
                  .filter((h) => h.TransitionName === 'TREE_VOTE_APPROVE')
                  .map((h) => h.CreatedBy),
              );
              const approves = voterNames.size;
              const snapshot: string[] | null =
                (txn as any).VoterSnapshot || null;
              const totalVoters = snapshot
                ? snapshot.length
                : 1 +
                  (txn.AdditionalApprovers
                    ? txn.AdditionalApprovers.length
                    : 0);
              const snapThreshold = (txn as any).VoteThresholdSnapshot || 0;
              const effectiveThreshold = snapThreshold > 0 ? snapThreshold : threshold;
              const quorum =
                effectiveThreshold > 0
                  ? effectiveThreshold
                  : Math.floor(totalVoters / 2) + 1;

              const activeApprs = [
                txn.CurrentApproverID,
                ...(txn.AdditionalApprovers || []),
              ].filter(
                (id) =>
                  id &&
                  id !== '' &&
                  id !== user?.EmployeeID &&
                  id !== user?.id,
              );
              txn.CurrentApproverID =
                activeApprs.length > 0 ? activeApprs[0] : (null as any);
              txn.AdditionalApprovers =
                activeApprs.length > 1 ? activeApprs.slice(1) : (null as any);

              if (approves >= quorum) {
                txn.CurrentApproverID = null as any;
                txn.AdditionalApprovers = null as any;
                txn.ApprovalResult = 'APPROVED';
              } else {
                await manager.save(Transaction, txn);
                return { success: true, nextStatus: txn.StatusCode };
              }
            } else {
              // ORG or ALL
              await this.approvalRouter.findNextApprover(
                txn,
                manager,
                (txn as any).ActiveApprovalTreeID || undefined,
              );
              if (!txn.CurrentApproverID || txn.CurrentApproverID === '') {
                txn.ApprovalResult = 'APPROVED';
              } else {
                await manager.save(Transaction, txn);
                return { success: true, nextStatus: txn.StatusCode };
              }
            }
          }

          // Follow up after tree vote
          const nextTransitions = snapshot
            ? snapshot.transitions.filter(
                (t: any) => t.FromStatusID === currentStatusId,
              )
            : await manager.find(WorkflowStatusTransition, {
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
                manager,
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
              // ttnb#406: unconditional fallback only when exactly one
              // non-reject candidate exists; otherwise fail closed instead
              // of guessing the first transition.
              const candidates = nextTransitions.filter(
                (t) =>
                  !t.TransitionName.toLowerCase().includes('từ chối') &&
                  !t.TransitionName.toLowerCase().includes('reject'),
              );
              if (candidates.length === 1) {
                matchedTransition = candidates[0];
              } else if (candidates.length > 1) {
                throw new BadRequestException(
                  'Không xác định được bước chuyển sau duyệt cho giao dịch này',
                );
              }
            }
          }

          if (matchedTransition) {
            activeTransitionId = matchedTransition.id;
            isSystemFollowUp = true;
          } else {
            await manager.save(Transaction, txn);
            return { success: true, nextStatus: txn.StatusCode };
          }
        }

        let transition: WorkflowStatusTransition | null = null;
        if (snapshot) {
          // ttnb#475: execute the version the document started with;
          // transitions added by later designer edits are invisible here.
          const snap = snapshot.transitions.find(
            (t: any) =>
              t.id === activeTransitionId && t.FromStatusID === currentStatusId,
          );
          if (snap) {
            transition = {
              ...snap,
              FromStatus: snapshot.statusById.get(snap.FromStatusID),
              ToStatus: snapshot.statusById.get(snap.ToStatusID),
            } as any;
          }
        } else {
          transition = await manager.findOne(WorkflowStatusTransition, {
            where: {
              id: activeTransitionId as string,
              FromStatusID: currentStatusId || undefined,
            },
            relations: {
              FromStatus: true,
              ToStatus: { Status: { Category: true } },
            },
          });
        }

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

        // Strict Maker-Checker: block self-approval by transition name or target approval category
        // Never block initial submit transitions ("Trình duyệt" / "Submit").
        const tNameLower = (transition.TransitionName || '').toLowerCase();
        const isSubmitTransition =
          tNameLower.includes('trình') || tNameLower.includes('submit');
        const toCategoryCode =
          (transition.ToStatus as any)?.Status?.Category?.CategoryCode ||
          (transition.ToStatus as any)?.Status?.Category?.Code ||
          '';
        // ttnb#422: explicit requiresApproval flag wins over the legacy
        // name/category heuristic (DECISION-049 auto-skip in the router
        // remains the tree-level mechanism; this gate covers real
        // transitions outside the parked-tree intercept).
        const rawProps: any =
          typeof transition.PropertiesJSON === 'string'
            ? (() => {
                try {
                  return JSON.parse(transition.PropertiesJSON);
                } catch {
                  return {};
                }
              })()
            : transition.PropertiesJSON || {};
        const isApprovalTransition =
          rawProps.requiresApproval === true
            ? true
            : rawProps.requiresApproval === false
              ? false
              : !isSubmitTransition &&
                (tNameLower.includes('duyệt') ||
                  tNameLower.includes('approve') ||
                  tNameLower.includes('chấp thuận') ||
                  ['APPROVED', 'COMPLETED', 'DONE'].includes(toCategoryCode));
        if (
          isApprovalTransition &&
          txn.CreatedBy &&
          currentUserId &&
          txn.CreatedBy === currentUserId
        ) {
          throw new ForbiddenException(
            'Không thể tự duyệt yêu cầu do chính mình tạo',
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
            manager,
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
            } else if (v.ScriptCode) {
              // ttnb#423: a named validator that is neither built-in nor
              // script-backed is a config error — fail closed.
              throw new BadRequestException(
                `Validator không tồn tại: ${v.ScriptCode}`,
              );
            }
          }
        }

        let nextStatus: WorkflowStatus | null =
          snapshot?.statusById.get(transition.ToStatusID) ?? null;
        if (!nextStatus && !snapshot) {
          nextStatus = await manager.findOne(WorkflowStatus, {
            where: { id: transition.ToStatusID },
            relations: { Status: true },
          });
        }
        if (!nextStatus) {
          throw new Error(`Target status ${transition.ToStatusID} not found`);
        }

        txn.StatusID = nextStatus.id;
        txn.StatusCode = nextStatus.Status?.StatusCode || nextStatus.StatusCode;
        txn.StatusName = nextStatus.Status?.StatusName || nextStatus.StatusName;
        await manager.save(Transaction, txn);

        // ttnb#476 (AUDIT3-13): inline ScriptContent runs BEFORE the
        // stage hook so scripts that adjust the transaction before money
        // moves keep their original semantics. Executor postFunctions
        // still run after the hook (below).
        if (
          properties?.postFunctions &&
          Array.isArray(properties.postFunctions)
        ) {
          const sortedScripts = [...properties.postFunctions].sort(
            (a: any, b: any) => (a.order || 0) - (b.order || 0),
          );
          for (const pf of sortedScripts) {
            const codeToRun = pf.ScriptContent || pf.code;
            if (codeToRun && codeToRun.trim() !== '') {
              await this.scriptExecutor.run(codeToRun, {
                txn,
                payload,
                user: currentUser,
              });
            }
          }
        }

        if (this.financialStageHookService) {
          // ttnb#447/#456/#476: stage hook runs BEFORE executor
          // postFunctions (inline scripts already ran above) and is the
          // only bucket-money path; remaining executor postFunctions are
          // same-bucket exceptions (force-hold) or bookkeeping.
          {
            const toStatusObj =
              (transition as any).ToStatus ||
              (transition as any).ToWorkflowStatus;
            stageExecuted = await this.financialStageHookService.onStageTransition({
              fromStage: this.financialStageHookService.resolveStage(
                (transition as any).FromStatus ||
                  (transition as any).FromWorkflowStatus,
              ),
              toStage: this.financialStageHookService.resolveStage(toStatusObj),
              toIsFinal: Boolean(toStatusObj?.IsFinal),
              transaction: txn,
              manager,
              userId: currentUser?.id,
              deferNotify,
            });
            // ttnb#455 (AUDIT2-06): a stage hold/reroute must trigger the
            // same conditional follow-up branching the legacy executor
            // path had via context.needsFollowUp (submit -> CHECK_BUDGET
            // -> PASS/FAIL), otherwise over-budget docs park mid-status.
            if (
              stageExecuted.includes('HOLD_BUDGET') ||
              stageExecuted.includes('HOLD_REROUTED')
            ) {
              needsFollowUp = true;
            }
          }
        }


        if (
          properties?.postFunctions &&
          Array.isArray(properties.postFunctions)
        ) {
          const sorted = properties.postFunctions.sort(
            (a: any, b: any) => (a.order || 0) - (b.order || 0),
          );
          for (const pf of sorted) {
            // ScriptContent already ran before the stage hook (above).
            const codeToRun = pf.ScriptContent || pf.code;
            const pfType = pf.type || pf.code || pf.ScriptCode;
            const executor = this.executorFactory.getExecutor(pfType);
            if (executor) {
              const context = { needsFollowUp: false, currentUser, deferNotify };
              await executor.execute(manager, txn, pf, context);
              if (context.needsFollowUp) {
                needsFollowUp = true;
              }
            } else if (!codeToRun) {
              // ttnb#423: unknown executor with no script fallback is a
              // config error — fail closed instead of silently skipping
              // (money-moving postFunctions must never vanish quietly).
              throw new BadRequestException(
                `Executor không tồn tại: ${pfType}`,
              );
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
          // ttnb#460: record stage money ops on every transition history,
          // not only the tree-vote branch.
          Comment:
            (payload?.comment || '') +
            (stageExecuted.length > 0
              ? ` [stage: ${stageExecuted.join(',')}]`
              : ''),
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
        if (
          nextStatusProps?.['routing.mode'] === 'APPROVAL_TREE' ||
          nextStatusProps?.routing?.mode === 'APPROVAL_TREE'
        ) {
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

        finalStatusCode =
          nextStatus.Status?.StatusCode || nextStatus.StatusCode;

        // Auto follow-up if needsFollowUp was set
        if (needsFollowUp) {
          const followUpTransitions: WorkflowStatusTransition[] = snapshot
            ? snapshot.transitions.filter(
                (t: any) => t.FromStatusID === nextStatus.id,
              )
            : await manager.find(WorkflowStatusTransition, {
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
                manager,
              );
              if (met) {
                autoTransition = t;
                break;
              }
            }
          }
          if (autoTransition) {
            activeTransitionId = autoTransition.id;
            isSystemFollowUp = true;
          } else {
            activeTransitionId = null;
          }
        } else {
          activeTransitionId = null;
        }
      }

        return {
          success: true,
          nextStatus: finalStatusCode,
          finalStatusCode,
        };
      }),
    );
    if (this.eventEmitter) {
      for (const d of deferredNotifies) {
        try {
          this.eventEmitter.emit(d.event, d.payload);
        } catch (err) {
          this.logger.warn(
            `Deferred notify ${d.event} failed: ${(err as Error).message}`,
          );
        }
      }
    }
    return result;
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

    const snapshot = await this.loadWorkflowSnapshot(
      this.dataSource.manager,
      txn.WorkflowID,
      txn.WorkflowVersion,
    );
    const transitions: any[] = snapshot
      ? snapshot.transitions.filter(
          (t: any) => t.FromStatusID === currentStatusId,
        )
      : await this.dataSource.manager.find(WorkflowStatusTransition, {
          where: { FromStatusID: currentStatusId },
        });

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
}
