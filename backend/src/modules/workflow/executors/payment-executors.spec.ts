import { Test, TestingModule } from '@nestjs/testing';
import { ChildPaymentHoldExecutor } from './child-payment-hold.executor';
import { PayableStageHandler } from '../stage-handlers/payable-stage.handler';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PaymentProfileUpdateExecutor } from './payment-profile-update.executor';
import { PaymentRequestStatusUpdateExecutor } from './payment-request-status-update.executor';
import { PaymentAdvanceClearingExecutor } from './payment-advance-clearing.executor';
import { BudgetReconcileService } from '../../budget/services/budget-reconcile.service';

describe('Payment Executors', () => {
  let childPaymentHold: ChildPaymentHoldExecutor;
  let paymentBudgetHold: PayableStageHandler;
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
        PayableStageHandler,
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
    paymentBudgetHold = module.get<PayableStageHandler>(
      PayableStageHandler,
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
  });
});
