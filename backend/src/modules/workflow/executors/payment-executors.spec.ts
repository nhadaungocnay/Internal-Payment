import { Test, TestingModule } from '@nestjs/testing';
import { MasterType1LockExecutor } from './master-type1-lock.executor';
import { MasterType4LockExecutor } from './master-type4-lock.executor';
import { ChildPaymentHoldExecutor } from './child-payment-hold.executor';
import { PaymentType2HoldExecutor } from './payment-type2-hold.executor';
import { PaymentType3HoldExecutor } from './payment-type3-hold.executor';
import { PaymentBudgetCommitExecutor } from './payment-budget-commit.executor';
import { ChildPaymentCancelExecutor } from './child-payment-cancel.executor';
import { PaymentType2CancelExecutor } from './payment-type2-cancel.executor';
import { PaymentStandardCancelExecutor } from './payment-standard-cancel.executor';
import { PaymentProfileUpdateExecutor } from './payment-profile-update.executor';
import { PaymentRequestStatusUpdateExecutor } from './payment-request-status-update.executor';
import { PaymentAdvanceClearingExecutor } from './payment-advance-clearing.executor';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';

describe('Payment Executors', () => {
  let masterType1Lock: MasterType1LockExecutor;
  let masterType4Lock: MasterType4LockExecutor;
  let childPaymentHold: ChildPaymentHoldExecutor;
  let paymentType2Hold: PaymentType2HoldExecutor;
  let paymentType3Hold: PaymentType3HoldExecutor;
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
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MasterType1LockExecutor,
        MasterType4LockExecutor,
        ChildPaymentHoldExecutor,
        PaymentType2HoldExecutor,
        PaymentType3HoldExecutor,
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
      ],
    }).compile();

    masterType1Lock = module.get<MasterType1LockExecutor>(
      MasterType1LockExecutor,
    );
    masterType4Lock = module.get<MasterType4LockExecutor>(
      MasterType4LockExecutor,
    );
    childPaymentHold = module.get<ChildPaymentHoldExecutor>(
      ChildPaymentHoldExecutor,
    );
    paymentType2Hold = module.get<PaymentType2HoldExecutor>(
      PaymentType2HoldExecutor,
    );
    paymentType3Hold = module.get<PaymentType3HoldExecutor>(
      PaymentType3HoldExecutor,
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
    expect(masterType1Lock).toBeDefined();
    expect(masterType4Lock).toBeDefined();
    expect(childPaymentHold).toBeDefined();
    expect(paymentType2Hold).toBeDefined();
    expect(paymentType3Hold).toBeDefined();
    expect(paymentBudgetCommit).toBeDefined();
    expect(childPaymentCancel).toBeDefined();
    expect(paymentType2Cancel).toBeDefined();
    expect(paymentStandardCancel).toBeDefined();
    expect(paymentProfileUpdate).toBeDefined();
    expect(paymentRequestStatusUpdate).toBeDefined();
    expect(paymentAdvanceClearing).toBeDefined();
  });
});
