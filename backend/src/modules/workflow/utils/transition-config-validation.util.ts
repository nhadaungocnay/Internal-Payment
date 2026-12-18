import { BadRequestException } from '@nestjs/common';

/**
 * Save-time validation for workflow diagram edges (ttnb#387 / V2-10).
 *
 * Historically an unknown executor code only logged a warning at runtime
 * and an unknown condition script failed mid-transition. The designer now
 * rejects the save when a referenced code does not exist.
 *
 * A postFunction entry is valid when EITHER its type/code is in the known
 * executor catalog OR it carries inline ScriptContent (script fallback,
 * still executed by the engine ahead of the executor lookup).
 */

export const BUILTIN_CONDITION_CODES = [
  'CONDITION_APPROVAL_APPROVE',
  'CONDITION_APPROVAL_REJECT',
  'CONDITION_BUDGET_PASS',
  'CONDITION_BUDGET_FAIL',
];

export const BUILTIN_VALIDATOR_CODES = [
  'BUDGET_REMAINING_VALIDATOR',
  'NO_SELF_APPROVAL_VALIDATOR',
  'PAYROLL_BUDGET_CHECK',
];

function entryCode(entry: any): string {
  return entry?.type || entry?.ScriptCode || entry?.code || '';
}

export function validateTransitionConfigs(params: {
  edges: any[];
  executorCodes: string[];
  conditionScriptCodes: string[];
  validatorScriptCodes: string[];
}): void {
  const executorSet = new Set(params.executorCodes);
  const conditionSet = new Set([
    ...BUILTIN_CONDITION_CODES,
    ...params.conditionScriptCodes,
  ]);
  const validatorSet = new Set([
    ...BUILTIN_VALIDATOR_CODES,
    ...params.validatorScriptCodes,
  ]);

  const problems: string[] = [];

  for (const edge of params.edges || []) {
    const label = edge?.label || edge?.TransitionName || '(unnamed)';
    const data = edge?.data || {};
    const props = edge?.PropertiesJSON || data;

    for (const pf of props?.postFunctions || []) {
      const code = entryCode(pf);
      const hasScriptContent = Boolean(pf?.ScriptContent || pf?.code);
      if (code && !executorSet.has(code) && !hasScriptContent) {
        problems.push(
          `Transition "${label}": unknown postFunction executor "${code}"`,
        );
      }
    }

    for (const v of props?.validators || []) {
      const code = entryCode(v);
      if (code && !validatorSet.has(code)) {
        problems.push(`Transition "${label}": unknown validator "${code}"`);
      }
    }

    collectConditionCodes(props?.conditions, (code) => {
      if (!conditionSet.has(code)) {
        problems.push(`Transition "${label}": unknown condition "${code}"`);
      }
    });
  }

  if (problems.length > 0) {
    throw new BadRequestException(
      `Workflow configuration invalid:\n- ${problems.join('\n- ')}`,
    );
  }
}

function collectConditionCodes(node: any, visit: (code: string) => void): void {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((n) => collectConditionCodes(n, visit));
    return;
  }
  if (typeof node === 'object') {
    const code = node.ScriptCode || node.code;
    if (code) visit(code);
    for (const value of Object.values(node)) {
      collectConditionCodes(value, visit);
    }
  }
}
