import { validateTransitionConfigs } from './transition-config-validation.util';

const base = {
  executorCodes: ['BUDGET_HOLD', 'APPROVAL_TRANSITION', 'PAYMENT_BUDGET_HOLD'],
  conditionScriptCodes: ['CUSTOM_COND'],
  validatorScriptCodes: ['CUSTOM_VAL'],
};

describe('validateTransitionConfigs (ttnb#387)', () => {
  it('accepts known codes and builtin conditions', () => {
    expect(() =>
      validateTransitionConfigs({
        ...base,
        edges: [
          {
            label: 'Submit',
            data: {
              conditions: [{ ScriptCode: 'CONDITION_BUDGET_PASS' }],
              validators: [{ ScriptCode: 'BUDGET_REMAINING_VALIDATOR' }],
              postFunctions: [{ ScriptCode: 'BUDGET_HOLD' }],
            },
          },
        ],
      }),
    ).not.toThrow();
  });

  it('rejects unknown executor without script content', () => {
    expect(() =>
      validateTransitionConfigs({
        ...base,
        edges: [
          {
            label: 'Submit',
            data: { postFunctions: [{ ScriptCode: 'NOPE' }] },
          },
        ],
      }),
    ).toThrow('unknown postFunction executor "NOPE"');
  });

  it('accepts unknown executor code when inline script content is present', () => {
    expect(() =>
      validateTransitionConfigs({
        ...base,
        edges: [
          {
            label: 'Submit',
            data: {
              postFunctions: [{ ScriptCode: 'NOPE', ScriptContent: 'return true;' }],
            },
          },
        ],
      }),
    ).not.toThrow();
  });

  it('rejects unknown validator and nested condition codes', () => {
    expect(() =>
      validateTransitionConfigs({
        ...base,
        edges: [
          {
            label: 'Submit',
            data: {
              validators: [{ ScriptCode: 'MISSING_VAL' }],
              conditions: {
                op: 'AND',
                conditions: [{ ScriptCode: 'MISSING_COND' }],
              },
            },
          },
        ],
      }),
    ).toThrow('Workflow configuration invalid');
  });
});
