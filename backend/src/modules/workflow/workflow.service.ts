import { Injectable, BadRequestException } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { SandboxService } from '../sandbox/sandbox.service';

import { WorkflowStatusTransition } from '../../../entities/WorkflowStatusTransition.entity';
import { TransitionCondition } from '../../../entities/TransitionCondition.entity';
import { TransitionValidator } from '../../../entities/TransitionValidator.entity';
import { TransitionFunction } from '../../../entities/TransitionFunction.entity';
import { WorkflowScriptRegistry } from '../../../entities/WorkflowScriptRegistry.entity';

@Injectable()
export class WorkflowService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly sandboxService: SandboxService
  ) {}

  /**
   * Executes a workflow transition
   * @param transitionId The ID of the WorkflowStatusTransition
   * @param documentData The current data of the ticket (Request/Advance/Payment) to inject into context
   */
  async executeTransition(transitionId: string, documentData: Record<string, any>) {
    const transitionRepo = this.dataSource.getRepository(WorkflowStatusTransition);
    const conditionRepo = this.dataSource.getRepository(TransitionCondition);
    const validatorRepo = this.dataSource.getRepository(TransitionValidator);
    const postFunctionRepo = this.dataSource.getRepository(TransitionFunction);

    const transition = await transitionRepo.findOne({
      where: { PrimaryKey: transitionId },
      relations: ['currentWorkflowStatus', 'nextWorkflowStatus'],
    });

    if (!transition) {
      throw new BadRequestException('Transition not found');
    }

    const contextData = {
      ticket: documentData,
      transition: transition
    };

    // 1. Evaluate Conditions (Should this transition be visible/allowed?)
    const conditions = await conditionRepo.find({
      where: { WorkflowStatusTransitionID: transitionId },
      relations: ['script'],
      order: { SEQ: 'ASC' }
    });

    for (const cond of conditions) {
      if (!cond.script || !cond.script.SourceCode) continue;
      
      const isAllowed = await this.sandboxService.executeScript(cond.script.SourceCode, contextData);
      if (isAllowed === false) {
        throw new BadRequestException(`Condition not met: ${cond.script.ScriptName}`);
      }
    }

    // 2. Evaluate Validators (Are the inputs valid to proceed?)
    const validators = await validatorRepo.find({
      where: { WorkflowStatusTransitionID: transitionId },
      relations: ['script'],
      order: { SEQ: 'ASC' }
    });

    for (const valid of validators) {
      if (!valid.script || !valid.script.SourceCode) continue;

      const isValid = await this.sandboxService.executeScript(valid.script.SourceCode, contextData);
      if (isValid === false) {
        throw new BadRequestException(valid.ErrorMessage || `Validation failed: ${valid.script.ScriptName}`);
      }
    }

    // 3. Execution (The caller is responsible for actually updating the Status in the DB, 
    // but the workflow engine dictates that it is approved to do so).
    // In a real system, the engine might also handle the DB update if it knows the entity.

    // 4. Fire Post-Functions asynchronously
    const postFunctions = await postFunctionRepo.find({
      where: { WorkflowStatusTransitionID: transitionId },
      relations: ['script'],
      order: { ExecutionOrder: 'ASC' }
    });

    // Run asynchronously without awaiting so the user gets instant response
    setTimeout(async () => {
      for (const fn of postFunctions) {
        if (!fn.script || !fn.script.SourceCode) continue;
        try {
          await this.sandboxService.executeScript(fn.script.SourceCode, contextData);
        } catch (e) {
          console.error(`Post-Function [${fn.script.ScriptName}] failed:`, e.message);
        }
      }
    }, 0);

    return {
      success: true,
      message: 'Transition executed successfully',
      nextStatus: transition.nextWorkflowStatus
    };
  }

  @OnEvent('workflow.transition.success')
  handleApprovalSuccess(payload: { referenceId: string }) {
    console.log(`[Workflow Engine] Received Approval Success for Request: ${payload.referenceId}. Auto-transitioning...`);
    // Logic to move the document to the next WorkflowStatus goes here.
  }

  @OnEvent('workflow.transition.rejected')
  handleApprovalRejected(payload: { referenceId: string }) {
    console.log(`[Workflow Engine] Received Approval Rejection for Request: ${payload.referenceId}. Reverting...`);
    // Logic to move the document back to Draft or Rejected goes here.
  }
}
