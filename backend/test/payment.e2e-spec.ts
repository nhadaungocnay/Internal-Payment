import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AppModule } from './../src/app.module';
import { DataSource } from 'typeorm';
import { Payment } from '../src/entities/payment/Payment.entity';
import { PaymentProfile } from '../src/entities/payment/PaymentProfile.entity';
import { PaymentRequest } from '../src/entities/payment/PaymentRequest.entity';
import { Transaction } from '../src/entities/transaction/Transaction.entity';
import { User } from '../src/entities/core/User.entity';
import { UserRole } from '../src/entities/core/UserRole.entity';
import { Role } from '../src/entities/core/Role.entity';
import { Employee } from '../src/entities/master-data/Employee.entity';
import { Department } from '../src/entities/master-data/Department.entity';
import { Request } from '../src/entities/request/Request.entity';
import { Budget } from '../src/entities/budget/Budget.entity';
import { Period } from '../src/entities/budget/Period.entity';
import { BudgetPeriod } from '../src/entities/budget/BudgetPeriod.entity';

/**
 * E2E for the Payment module (TASK-PAY-API).
 * Covers: transactional create, Master-Profile auto-creation, idempotency (double-submit), RBAC list.
 *
 * Auth strategy: GlobalPermissionsGuard is an APP_GUARD and runs BEFORE the controller-level
 * JwtAuthGuard, self-verifying the Bearer token against the DB. So instead of overriding guards
 * (which does not reliably replace the APP_GUARD instance), this suite mints REAL JWTs through
 * the app's JwtService for a real seeded admin + temporary USER users.
 */
describe('PaymentModule (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let paymentRepo: ReturnType<DataSource['getRepository']>;
  let profileRepo: ReturnType<DataSource['getRepository']>;
  let linksRepo: ReturnType<DataSource['getRepository']>;
  let txRepo: ReturnType<DataSource['getRepository']>;
  let jwtService: JwtService;

  const ADMIN_ID = '00000000-0000-0000-0000-000000000002';
  const USER_ROLE_ID = '00000000-0000-0000-0000-000000000013';
  const USER_A_ID = 'f1000000-0000-0000-0000-0000000000a1';
  const USER_A_EMP = 'e1000000-0000-0000-0000-0000000000a1';
  const USER_B_ID = 'f1000000-0000-0000-0000-0000000000b1';
  const USER_B_EMP = 'e1000000-0000-0000-0000-0000000000b1';

  let transactionTypeId: string;
  let requestId: string;
  let budgetPeriodId: string;
  const createdPaymentIds: string[] = [];

  const mintToken = (userId: string, username: string) =>
    `Bearer ${jwtService.sign({ username, sub: userId })}`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      // The suite makes many POSTs to the create route (route-level throttle = 10/60s),
      // which is shared across tests. Disable the throttle for deterministic e2e runs.
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // SystemSeedService runs on bootstrap; on a fresh DB the seeded admin
    // and transaction types may land after init() resolves. Poll until
    // ready instead of racing the seed (caused spurious 401s).
    const dsForSeed = app.get(DataSource);
    for (let attempt = 0; attempt < 75; attempt++) {
      const admin = await dsForSeed
        .getRepository(User)
        .findOneBy({ id: ADMIN_ID });
      const types = await dsForSeed.query(
        'SELECT COUNT(*) AS c FROM "TransactionType"',
      );
      if (admin && Number(types[0]?.c) > 0) break;
      await new Promise((r) => setTimeout(r, 200));
    }

    dataSource = app.get(DataSource);
    paymentRepo = dataSource.getRepository(Payment);
    profileRepo = dataSource.getRepository(PaymentProfile);
    linksRepo = dataSource.getRepository(PaymentRequest);
    txRepo = dataSource.getRepository(Transaction);
    jwtService = app.get(JwtService);

    // Fixtures via repositories (dialect-neutral; raw $1 SQL only worked
    // on Postgres and silently failed on SQLite fresh DBs).
    const deptRepo = dataSource.getRepository(Department);
    const empRepo = dataSource.getRepository(Employee);
    const userRepo = dataSource.getRepository(User);
    const userRoleRepo = dataSource.getRepository(UserRole);
    const roleRepo = dataSource.getRepository(Role);

    const deptId = 'd1000000-0000-0000-0000-0000000000e1';
    if (!(await deptRepo.findOneBy({ id: deptId }))) {
      await deptRepo.save(
        deptRepo.create({ id: deptId, DepartmentCode: 'E2E-DEPT', DepartmentName: 'E2E Department', Active: true } as any),
      );
    }
    for (const [empId, code, name] of [
      [USER_A_EMP, 'E2E-A', 'E2E User A'],
      [USER_B_EMP, 'E2E-B', 'E2E User B'],
    ] as const) {
      if (!(await empRepo.findOneBy({ id: empId }))) {
        await empRepo.save(
          empRepo.create({ id: empId, EmployeeCode: code, EmployeeName: name, DepartmentID: deptId, Active: true } as any),
        );
      }
    }
    const userRole = await roleRepo.findOneBy({ RoleCode: 'USER' });
    for (const [userId, username, empId, urId] of [
      [USER_A_ID, 'e2e-user-a', USER_A_EMP, 'f1000000-0000-0000-ffff-0000000000a1'],
      [USER_B_ID, 'e2e-user-b', USER_B_EMP, 'f1000000-0000-0000-ffff-0000000000b1'],
    ] as const) {
      if (!(await userRepo.findOneBy({ id: userId }))) {
        await userRepo.save(
          userRepo.create({ id: userId, Username: username, PasswordHash: 'x', Active: true, EmployeeID: empId } as any),
        );
      }
      if (userRole && !(await userRoleRepo.findOneBy({ id: urId }))) {
        await userRoleRepo.save(
          userRoleRepo.create({ id: urId, UserID: userId, RoleID: userRole.id } as any),
        );
      }
    }

    // System-seeded transaction type + self-made request/budget fixtures.
    const txType = await dataSource
      .getRepository('TransactionType')
      .findOne({ where: { TransactionTypeCode: 'PAY_EXPENSE_DIRECT' } });
    const budgetRepo = dataSource.getRepository(Budget);
    const periodRepo = dataSource.getRepository(Period);
    const bpRepo = dataSource.getRepository(BudgetPeriod);
    const budget =
      (await budgetRepo.findOneBy({ BudgetCode: 'E2E-BG' })) ||
      (await budgetRepo.save(
        budgetRepo.create({ BudgetCode: 'E2E-BG', BudgetName: 'E2E Budget', Active: true } as any),
      ));
    // Seeded admin user references this employee id; create it on fresh DBs
    // so payment creation's requester validation passes for admin tokens.
    const adminEmpId = 'e0000000-0000-0000-0000-000000000002';
    if (!(await empRepo.findOneBy({ id: adminEmpId }))) {
      await empRepo.save(
        empRepo.create({ id: adminEmpId, EmployeeCode: 'E2E-ADMIN', EmployeeName: 'E2E Admin', DepartmentID: deptId, Active: true } as any),
      );
    }
    const period = await periodRepo.save(
      periodRepo.create({
        PeriodCode: 202601,
        PeriodName: 'E2E 2026-01',
        BeginDate: new Date('2026-01-01'),
        EndDate: new Date('2026-01-31'),
      } as any),
    );
    const bp = await bpRepo.save(
      bpRepo.create({
        BudgetID: budget.id,
        PeriodID: period.id,
        AllocatedAmount: 100000000,
        AdjustmentAmount: 0,
        ReservedAmount: 0,
        PayableAmount: 0,
        AdvancedAmount: 0,
        CommittedAmount: 0,
      } as any),
    );
    const reqRepo = dataSource.getRepository(Request);
    const req = await reqRepo.save(
      reqRepo.create({
        Title: 'E2E Request',
        RequesterID: USER_A_EMP,
        DepartmentID: deptId,
        BudgetPeriodID: bp.id,
        TotalAmount: 10000000,
        TotalAmountPaid: 0,
        TotalAmountRemaining: 10000000,
      } as any),
    );

    transactionTypeId = txType
      ? txType.id
      : 'ff000000-0000-0000-0000-000000000013'; // PAY_EXPENSE_DIRECT seed id
    requestId = req.id;
    budgetPeriodId = bp.id;
  });

  afterAll(async () => {
    // Cleanup ONLY the records created by this suite.
    const ids = [...createdPaymentIds];
    if (ids.length > 0) {
      await linksRepo
        .createQueryBuilder()
        .delete()
        .where('"PaymentID" IN (:...ids)', { ids })
        .execute()
        .catch(() => undefined);
      const txIds = await paymentRepo
        .createQueryBuilder('p')
        .select('p."TransactionNodeID"', 'tid')
        .where('p.id IN (:...ids)', { ids })
        .getRawMany();
      await paymentRepo
        .createQueryBuilder()
        .delete()
        .where('id IN (:...ids)', { ids })
        .execute()
        .catch(() => undefined);
      await profileRepo
        .createQueryBuilder()
        .delete()
        .where('"ContractID" = :cid', { cid: requestId })
        .execute()
        .catch(() => undefined);
      const realTxIds = txIds.map((r: any) => r.tid).filter((v: any) => !!v);
      if (realTxIds.length > 0) {
        await txRepo
          .createQueryBuilder()
          .delete()
          .where('id IN (:...txIds)', { txIds: realTxIds })
          .execute()
          .catch(() => undefined);
      }
    }
    // Remove temp users.
    await dataSource
      .query(`DELETE FROM "UserRole" WHERE "UserID" IN ($1, $2)`, [
        USER_A_ID,
        USER_B_ID,
      ])
      .catch(() => undefined);
    await dataSource
      .query(`DELETE FROM "User" WHERE id IN ($1, $2)`, [USER_A_ID, USER_B_ID])
      .catch(() => undefined);
    await app.close();
  });

  it('POST /v1/payments creates a payment + details + junction inside a transaction', async () => {
    const payload = {
      PaymentType: 'ONE_OFF_PURCHASE',
      Title: 'E2E Thanh toán mua hàng 1 lần',
      TransactionTypeID: transactionTypeId,
      Requests: [
        {
          RequestID: requestId,
          AmountFromReserved: 1000000,
          AmountFromAvailable: 1000000,
        },
      ],
      Details: [
        { Description: 'Văn phòng phẩm', EmployeeAmount: 1500000 },
        { Description: 'Linh kiện', EmployeeAmount: 500000 },
      ],
    };

    const res = await request(app.getHttpServer())
      .post('/v1/payments')
      .set('Authorization', mintToken(USER_A_ID, 'e2e-user-a'))
      .set('Idempotency-Key', `e2e-key-${Date.now()}`)
      .send(payload)
      .expect(201);

    const created = res.body.data;
    expect(created).toBeTruthy();
    expect(created.id).toBeTruthy();
    expect(created.TransactionNodeID).toBeTruthy();
    expect(Number(created.TotalAmount)).toBe(2000000);
    createdPaymentIds.push(created.id);

    // Details persisted
    const withDetails = await paymentRepo.findOne({
      where: { id: created.id },
      relations: { Details: true },
    });
    expect(withDetails).toBeTruthy();
    expect(withDetails!.Details.length).toBe(2);

    // Junction persisted
    const links = await linksRepo.find({ where: { PaymentID: created.id } });
    expect(links.length).toBe(1);
    expect(links[0].RequestID).toBe(requestId);

    // A Transaction node was created for the workflow
    const tx = await txRepo.findOne({
      where: { id: created.TransactionNodeID },
    });
    expect(tx).toBeTruthy();
    expect(tx!.TransactionSEQ).toBeTruthy();
  });

  it('CONTRACT_FROM_REQUEST auto-creates the Master PaymentProfile (upsert, not duplicate)', async () => {
    const contractTxType = await dataSource
      .getRepository('TransactionType')
      .findOne({ where: { TransactionTypeCode: 'PAY_CONTRACT_REQUEST' } });
    const payload = {
      PaymentType: 'CONTRACT_FROM_REQUEST',
      Title: 'E2E Thanh toán đợt 1 hợp đồng',
      TransactionTypeID: contractTxType?.id || transactionTypeId,
      RequestID: requestId,
      Details: [{ Description: 'Đợt 1', EmployeeAmount: 3000000 }],
    };

    const res1 = await request(app.getHttpServer())
      .post('/v1/payments')
      .set('Authorization', mintToken(ADMIN_ID, 'admin'))
      .set('Idempotency-Key', `e2e-contract-${Date.now()}`)
      .send(payload)
      .expect(201);

    expect(res1.body.data.PaymentProfileID).toBeTruthy();
    createdPaymentIds.push(res1.body.data.id);

    const res2 = await request(app.getHttpServer())
      .post('/v1/payments')
      .set('Authorization', mintToken(ADMIN_ID, 'admin'))
      .set('Idempotency-Key', `e2e-contract-${Date.now()}-b`)
      .send({
        ...payload,
        Title: 'E2E Thanh toán đợt 2 hợp đồng',
      })
      .expect(201);

    // Same master profile (no duplicate Master created)
    expect(res2.body.data.PaymentProfileID).toBe(
      res1.body.data.PaymentProfileID,
    );
    createdPaymentIds.push(res2.body.data.id);

    const profiles = await profileRepo.find({
      where: { ContractID: requestId },
    });
    expect(profiles.length).toBe(1);
  });

  it('blocks double-submit via Idempotency-Key', async () => {
    const key = `e2e-dup-${Date.now()}`;
    const payload = {
      PaymentType: 'DIRECT_EXPENSE',
      Title: 'E2E Chi trực tiếp',
      TransactionTypeID: transactionTypeId,
      BudgetPeriodID: budgetPeriodId,
      Details: [{ Description: 'Khoản chi nhỏ', EmployeeAmount: 100000 }],
    };

    const before = await paymentRepo.count();
    const res1 = await request(app.getHttpServer())
      .post('/v1/payments')
      .set('Authorization', mintToken(USER_A_ID, 'e2e-user-a'))
      .set('Idempotency-Key', key)
      .send(payload)
      .expect(201);

    const res2 = await request(app.getHttpServer())
      .post('/v1/payments')
      .set('Authorization', mintToken(USER_A_ID, 'e2e-user-a'))
      .set('Idempotency-Key', key)
      .send(payload)
      .expect(201);

    // Same payload + same key => the interceptor returns the cached response (no new record).
    expect(res2.body.data.id).toBe(res1.body.data.id);
    createdPaymentIds.push(res1.body.data.id);
    const after = await paymentRepo.count();
    expect(after).toBe(before + 1);
  });

  it('GET /v1/payments enforces Row-Level Security (USER sees only own + watched)', async () => {
    // As USER-A, create one payment (will be "mine" via tx.CreatedBy = USER_A_ID)
    const payload = {
      PaymentType: 'DIRECT_EXPENSE',
      Title: 'E2E Phiếu của user A',
      TransactionTypeID: transactionTypeId,
      BudgetPeriodID: budgetPeriodId,
      Details: [{ Description: 'Khoản của tôi', EmployeeAmount: 200000 }],
    };
    const rbacRes = await request(app.getHttpServer())
      .post('/v1/payments')
      .set('Authorization', mintToken(USER_A_ID, 'e2e-user-a'))
      .set('Idempotency-Key', `e2e-rbac-${Date.now()}`)
      .send(payload)
      .expect(201);
    createdPaymentIds.push(rbacRes.body.data.id);

    // Now query as a different USER (USER-B): must NOT see USER-A's payment (not a watcher).
    const res = await request(app.getHttpServer())
      .get('/v1/payments?limit=100')
      .set('Authorization', mintToken(USER_B_ID, 'e2e-user-b'))
      .expect(200);
    const list: any[] = res.body.data || [];
    for (const item of list) {
      expect(item.TransactionNode?.CreatedBy).not.toBe(USER_A_ID);
    }

    // And USER-A itself CAN see its own payment.
    const resSelf = await request(app.getHttpServer())
      .get('/v1/payments?limit=100')
      .set('Authorization', mintToken(USER_A_ID, 'e2e-user-a'))
      .expect(200);
    const idsSelf: string[] = (resSelf.body.data || []).map((i: any) => i.id);
    expect(idsSelf).toContain(rbacRes.body.data.id);
  });

  it('GET /v1/payments as ADMIN sees all payments', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/payments?limit=100')
      .set('Authorization', mintToken(ADMIN_ID, 'admin'))
      .expect(200);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(3);
  });

  it('GET /v1/payments/:id shields other users payments (RLS on details too)', async () => {
    // Create a payment owned by USER_A.
    const payload = {
      PaymentType: 'DIRECT_EXPENSE',
      Title: 'E2E Phiếu riêng của A',
      TransactionTypeID: transactionTypeId,
      BudgetPeriodID: budgetPeriodId,
      Details: [{ Description: 'Khoản bí mật của A', EmployeeAmount: 800000 }],
    };
    const createRes = await request(app.getHttpServer())
      .post('/v1/payments')
      .set('Authorization', mintToken(USER_A_ID, 'e2e-user-a'))
      .set('Idempotency-Key', `e2e-rbac-id-${Date.now()}`)
      .send(payload)
      .expect(201);
    const pid = createRes.body.data.id;
    createdPaymentIds.push(pid);

    // USER_A (owner) can read its own payment.
    await request(app.getHttpServer())
      .get(`/v1/payments/${pid}`)
      .set('Authorization', mintToken(USER_A_ID, 'e2e-user-a'))
      .expect(200);

    // USER_B (stranger) MUST NOT read it.
    await request(app.getHttpServer())
      .get(`/v1/payments/${pid}`)
      .set('Authorization', mintToken(USER_B_ID, 'e2e-user-b'))
      .expect(404);

    // ADMIN can read any payment.
    await request(app.getHttpServer())
      .get(`/v1/payments/${pid}`)
      .set('Authorization', mintToken(ADMIN_ID, 'admin'))
      .expect(200);
  });

  it('GET /v1/payments/profiles lists Master profiles (Admin sees all)', async () => {
    const res = await request(app.getHttpServer())
      .get('/v1/payments/profiles')
      .set('Authorization', mintToken(ADMIN_ID, 'admin'))
      .expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
