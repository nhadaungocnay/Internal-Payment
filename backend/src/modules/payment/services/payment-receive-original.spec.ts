import { PaymentService } from './payment.service';

function makeService(payment: any) {
  const service: any = new PaymentService(
    {
      findOne: jest.fn().mockResolvedValue(payment),
      save: jest.fn().mockImplementation((v: any) => Promise.resolve(v)),
    } as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    {} as any,
    { manager: {} } as any,
  );
  return service;
}

describe('PaymentService.markOriginalDocumentReceived (ttnb#385)', () => {
  it('records receiver and timestamp for the assigned accountant', async () => {
    const payment: any = {
      id: 'pay-1',
      AccountantID: 'emp-acc-1',
      OriginalDocumentReceivedAt: null,
      OriginalDocumentReceivedBy: null,
    };
    const service = makeService(payment);
    const result = await service.markOriginalDocumentReceived('pay-1', {
      employeeId: 'emp-acc-1',
      roles: [],
    });
    expect(result.OriginalDocumentReceivedBy).toBe('emp-acc-1');
    expect(result.OriginalDocumentReceivedAt).toBeInstanceOf(Date);
  });

  it('is idempotent when already received', async () => {
    const receivedAt = new Date('2026-01-01T00:00:00Z');
    const payment: any = {
      id: 'pay-1',
      AccountantID: 'emp-acc-1',
      OriginalDocumentReceivedAt: receivedAt,
      OriginalDocumentReceivedBy: 'emp-acc-1',
    };
    const service = makeService(payment);
    const result = await service.markOriginalDocumentReceived('pay-1', {
      employeeId: 'emp-other',
      roles: [],
    });
    expect(result.OriginalDocumentReceivedAt).toEqual(receivedAt);
  });

  it('rejects users who are neither assigned accountant nor accountant role', async () => {
    const payment: any = {
      id: 'pay-1',
      AccountantID: 'emp-acc-1',
      OriginalDocumentReceivedAt: null,
      OriginalDocumentReceivedBy: null,
    };
    const service = makeService(payment);
    await expect(
      service.markOriginalDocumentReceived('pay-1', {
        employeeId: 'emp-other',
        roles: ['USER'],
      }),
    ).rejects.toThrow('Chỉ kế toán phụ trách');
  });
});
