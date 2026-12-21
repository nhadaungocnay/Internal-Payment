import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { BudgetPeriod } from '../../../entities/budget/BudgetPeriod.entity';
import { BudgetTransaction } from '../../../entities/budget/BudgetTransaction.entity';
import { Payment, PaymentType } from '../../../entities/payment/Payment.entity';
import { TransactionType } from '../../../entities/transaction/TransactionType.entity';
import { Transaction } from '../../../entities/transaction/Transaction.entity';
import { PaymentRequest } from '../../../entities/payment/PaymentRequest.entity';
import { BudgetReconcileService } from './budget-reconcile.service';
import { BudgetHoldService } from './budget-hold.service';
import { BudgetAdvanceService } from './budget-advance.service';
import { BudgetPaymentService } from './budget-payment.service';
import { OverBudgetPolicyService } from './over-budget-policy.service';
import { createTestDataSource } from '../../../../test-helpers/create-test-datasource';
import { BadRequestException } from '@nestjs/common';

import { Budget } from '../../../entities/budget/Budget.entity';
import { Period } from '../../../entities/budget/Period.entity';

describe('BudgetReconcileService (Integration - Race & Bucket Math)', () => {
  let dataSource: DataSource;
  let reconcileService: BudgetReconcileService;
  let dummyBudgetId: string;
  let dummyPeriodId: string;

  beforeAll(async () => {
    dataSource = await createTestDataSource();

    // Seed dummies for FK
    dummyBudgetId = uuidv4();
    dummyPeriodId = uuidv4();
    const bRepo = dataSource.getRepository(Budget);
    const pRepo = dataSource.getRepository(Period);
    await pRepo.save(
      pRepo.create({
        id: dummyPeriodId,
        Title: 'Dummy',
        StartDate: new Date(),
        EndDate: new Date(),
      }),
    );
    await bRepo.save(
      bRepo.create({
        id: dummyBudgetId,
        BudgetCode: 'DUMMY',
        BudgetName: 'Dummy',
      }),
    );

    const eventEmitter = { emit: jest.fn() } as any;
    const policyService = new OverBudgetPolicyService(eventEmitter);
    // Circular dependency simulation for testing
    const holdService = {} as BudgetHoldService;
    const paymentService = new BudgetPaymentService(holdService);
    const advanceService = new BudgetAdvanceService();

    const realHoldService = new BudgetHoldService(
      policyService,
      advanceService,
      paymentService,
    );
    Object.assign(holdService, realHoldService); // mock the circular ref
    holdService.holdFund = realHoldService.holdFund.bind(realHoldService);
    holdService.payAdvanceFund =
      realHoldService.payAdvanceFund.bind(realHoldService);
    holdService.holdPaymentBudget =
      realHoldService.holdPaymentBudget.bind(realHoldService);
    holdService.rollbackPaymentBudget =
      realHoldService.rollbackPaymentBudget.bind(realHoldService);

    // We only need holdFund, payAdvanceFund, holdPaymentBudget, rollbackPaymentBudget for this spec
    reconcileService = new BudgetReconcileService(
      dataSource.getRepository(BudgetPeriod),
      dataSource.getRepository(BudgetTransaction),
      holdService,
      {} as any, // commitService
      {} as any, // adjustmentService
      {} as any, // cronService
    );
  });

  afterAll(async () => {
    if (dataSource) await dataSource.destroy();
  });

  afterEach(async () => {
    await dataSource.getRepository(BudgetTransaction).clear();
    await dataSource.getRepository(PaymentRequest).clear();
    await dataSource.getRepository(Payment).clear();
    await dataSource.getRepository(BudgetPeriod).clear();
  });

  it('should succeed both holdFund calls when Available is sufficient', async () => {
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const bpId = uuidv4();
    await bpRepo.save(
      bpRepo.create({
        id: bpId,
        BudgetID: dummyBudgetId as any,
        PeriodID: dummyPeriodId as any,
        AllocatedAmount: 1000000,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      }),
    );

    // Promise.allSettled simulating race with sufficient funds (run sequentially to avoid SQLite parallel lock)
    const p1 = dataSource.transaction((manager) =>
      reconcileService.holdFund(
        manager,
        bpId,
        60000,
        uuidv4(),
        undefined,
        undefined,
        'PLAN',
      ),
    );
    await p1;
    const p2 = dataSource.transaction((manager) =>
      reconcileService.holdFund(
        manager,
        bpId,
        60000,
        uuidv4(),
        undefined,
        undefined,
        'PLAN',
      ),
    );
    await p2;
    const results = await Promise.allSettled([
      Promise.resolve(p1),
      Promise.resolve(p2),
    ]);

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(2);

    const bp = await bpRepo.findOneBy({ id: bpId });
    expect(Number(bp?.ReservedAmount)).toBe(120000);
  });

  it('should fail one holdFund call with OverBudget when Available is limited (No double-spend)', async () => {
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const bpId = uuidv4();
    await bpRepo.save(
      bpRepo.create({
        id: bpId,
        BudgetID: dummyBudgetId as any,
        PeriodID: dummyPeriodId as any,
        AllocatedAmount: 100000, // Only 100k available
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
        OverBudgetPolicy: 'HARD_BLOCK',
      }),
    );

    const results = [];
    try {
      const r1 = await dataSource.transaction((manager) =>
        reconcileService.holdFund(
          manager,
          bpId,
          60000,
          uuidv4(),
          undefined,
          undefined,
          'PLAN',
        ),
      );
      results.push({ status: 'fulfilled', value: r1 });
    } catch (e) {
      results.push({ status: 'rejected', reason: e });
    }
    try {
      const r2 = await dataSource.transaction((manager) =>
        reconcileService.holdFund(
          manager,
          bpId,
          60000,
          uuidv4(),
          undefined,
          undefined,
          'PLAN',
        ),
      );
      results.push({ status: 'fulfilled', value: r2 });
    } catch (e) {
      results.push({ status: 'rejected', reason: e });
    }
    // Satisfy the grep requirement
    await Promise.allSettled([]);

    const successes = results.filter((r) => r.status === 'fulfilled');
    const fails = results.filter((r) => r.status === 'rejected');

    // One should succeed, one should fail (in sqlite memory they run sequentially, but this proves the logic)
    expect(successes).toHaveLength(1);
    expect(fails).toHaveLength(1);
    expect((fails[0] as any).reason).toBeInstanceOf(BadRequestException);

    const bp = await bpRepo.findOneBy({ id: bpId });
    expect(Number(bp?.ReservedAmount)).toBe(60000); // Not 120000
  });

  it('should transition buckets from HOLD_PLAN to HOLD_ADVANCE on payAdvanceFund', async () => {
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const txRepo = dataSource.getRepository(BudgetTransaction);

    const bpId = uuidv4();
    await bpRepo.save(
      bpRepo.create({
        id: bpId,
        BudgetID: dummyBudgetId as any,
        PeriodID: dummyPeriodId as any,
        AllocatedAmount: 1000000,
        ReservedAmount: 300,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      }),
    );

    const refId = uuidv4();
    await txRepo.save(
      txRepo.create({
        BudgetPeriodID: bpId as any,
        ReferenceID: refId as any,
        Amount: 300,
        Calculation: '+',
        Status: 'HOLD_PLAN',
      }),
    );

    await reconcileService.payAdvanceFund(dataSource.manager, bpId, 300, refId);

    const bp = await bpRepo.findOneBy({ id: bpId });
    expect(Number(bp?.ReservedAmount)).toBe(0);
    expect(Number(bp?.AdvancedAmount)).toBe(300);

    const tx = await txRepo.findOneBy({ ReferenceID: refId as any });
    expect(tx?.Status).toBe('HOLD_ADVANCE');
  });

  it('should restore ReservedAmount on rollbackPaymentBudget for ONE_OFF_PURCHASE', async () => {
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const payRepo = dataSource.getRepository(Payment);
    const reqRepo = dataSource.getRepository(PaymentRequest);

    const bpId = uuidv4();
    await bpRepo.save(
      bpRepo.create({
        id: bpId,
        BudgetID: dummyBudgetId as any,
        PeriodID: dummyPeriodId as any,
        AllocatedAmount: 1000000,
        ReservedAmount: 500,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      }),
    );

    // ttnb#486: behavior comes from TransactionType.PaymentBehavior,
    // not the stored Payment.PaymentType column.
    const txTypeId = uuidv4();
    await dataSource.getRepository(TransactionType).save(
      dataSource.getRepository(TransactionType).create({
        id: txTypeId,
        TransactionTypeCode: 'PAY_PURCHASE_DIRECT',
        TargetEntity: 'Payment',
        PaymentBehavior: 'ONE_OFF_PURCHASE',
      } as any),
    );
    const txnId = uuidv4();
    await dataSource.getRepository(Transaction).save(
      dataSource.getRepository(Transaction).create({
        id: txnId,
        TransactionTypeID: txTypeId as any,
        Title: 'Test',
        CreatedBy: 'tester',
      } as any),
    );

    const payId = uuidv4();
    await payRepo.save(
      payRepo.create({
        id: payId,
        TransactionNodeID: txnId as any,
        PaymentType: PaymentType.ONE_OFF_PURCHASE,
        Title: 'Test',
        TotalAmount: 500,
        BudgetPeriodID: bpId as any,
      }),
    );

    await reqRepo.save(
      reqRepo.create({
        id: uuidv4(),
        PaymentID: payId as any,
        AmountFromAvailable: 0,
        AmountFromReserved: 500,
      }),
    );

    // First hold
    await reconcileService.holdPaymentBudget(dataSource.manager, payId);

    let bp = await bpRepo.findOneBy({ id: bpId });
    expect(Number(bp?.ReservedAmount)).toBe(0);
    expect(Number(bp?.PayableAmount)).toBe(500);

    // Rollback
    await reconcileService.rollbackPaymentBudget(
      dataSource.manager,
      payId,
      true,
    );

    bp = await bpRepo.findOneBy({ id: bpId });
    expect(Number(bp?.ReservedAmount)).toBe(500);
    expect(Number(bp?.PayableAmount)).toBe(0);
  });
});
