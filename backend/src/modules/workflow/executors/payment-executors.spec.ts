import { Test, TestingModule } from '@nestjs/testing';
import { ChildPaymentHoldExecutor } from './child-payment-hold.executor';
import { PaymentBudgetHoldExecutor } from './payment-budget-hold.executor';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaymentBudgetCommitExecutor } from './payment-budget-commit.executor';
import { ChildPaymentCancelExecutor } from './child-payment-cancel.executor';
import { PaymentType2CancelExecutor } from './payment-type2-cancel.executor';
import { PaymentStandardCancelExecutor } from './payment-standard-cancel.executor';
import { PaymentProfileUpdateExecutor } from './payment-profile-update.executor';
import { PaymentRequestStatusUpdateExecutor } from './payment-request-status-update.executor';
import { PaymentAdvanceClearingExecutor } from './payment-advance-clearing.executor';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';

describe('Payment Executors', () => {
  let childPaymentHold: ChildPaymentHoldExecutor;
  let paymentBudgetHold: PaymentBudgetHoldExecutor;
  let paymentBudgetCommit: PaymentBudgetCommitExecutor;
  let childPaymentCancel: ChildPaymentCancelExecutor;
  let paymentType2Cancel: PaymentType2CancelExecutor;
  let paymentStandardCancel: PaymentStandardCancelExecutor;
  let paymentProfileUpdate: PaymentProfileUpdateExecutor;
  let paymentRequestStatusUpdate: PaymentRequestStatusUpdateExecutor;
  let paymentAdvanceClearing: PaymentAdvanceClearingExecutor;

  const mockBudgetReconcileService = {
    commitFund: jest.fn(),
    cancelFund: jest.fn(),
    holdPaymentBudget: jest.fn().mockResolvedValue({ action: 'PASS' }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChildPaymentHoldExecutor,
        PaymentBudgetHoldExecutor,
        PaymentBudgetCommitExecutor,
        ChildPaymentCancelExecutor,
        PaymentType2CancelExecutor,
        PaymentStandardCancelExecutor,
        PaymentProfileUpdateExecutor,
        PaymentRequestStatusUpdateExecutor,
        PaymentAdvanceClearingExecutor,
        {
          provide: BudgetReconcileService,
          useValue: mockBudgetReconcileService,
        },
        {
          provide: EventEmitter2,
          useValue: { emit: jest.fn() },
        },
      ],
    }).compile();

    childPaymentHold = module.get<ChildPaymentHoldExecutor>(
      ChildPaymentHoldExecutor,
    );
    paymentBudgetHold = module.get<PaymentBudgetHoldExecutor>(
      PaymentBudgetHoldExecutor,
    );
    paymentBudgetCommit = module.get<PaymentBudgetCommitExecutor>(
      PaymentBudgetCommitExecutor,
    );
    childPaymentCancel = module.get<ChildPaymentCancelExecutor>(
      ChildPaymentCancelExecutor,
    );
    paymentType2Cancel = module.get<PaymentType2CancelExecutor>(
      PaymentType2CancelExecutor,
    );
    paymentStandardCancel = module.get<PaymentStandardCancelExecutor>(
      PaymentStandardCancelExecutor,
    );
    paymentProfileUpdate = module.get<PaymentProfileUpdateExecutor>(
      PaymentProfileUpdateExecutor,
    );
    paymentRequestStatusUpdate = module.get<PaymentRequestStatusUpdateExecutor>(
      PaymentRequestStatusUpdateExecutor,
    );
    paymentAdvanceClearing = module.get<PaymentAdvanceClearingExecutor>(
      PaymentAdvanceClearingExecutor,
    );
  });

  it('all executors should be defined', () => {
    expect(childPaymentHold).toBeDefined();
    expect(paymentBudgetHold).toBeDefined();
    expect(paymentBudgetCommit).toBeDefined();
    expect(childPaymentCancel).toBeDefined();
    expect(paymentType2Cancel).toBeDefined();
    expect(paymentStandardCancel).toBeDefined();
    expect(paymentProfileUpdate).toBeDefined();
    expect(paymentRequestStatusUpdate).toBeDefined();
    expect(paymentAdvanceClearing).toBeDefined();
  });
});
