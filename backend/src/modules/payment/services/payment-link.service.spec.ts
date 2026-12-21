import { PaymentLinkService } from './payment-link.service';

describe('PaymentLinkService cumulative request guard (ttnb#495)', () => {
  function makeManager(existingLinks: any[]) {
    return {
      findOne: jest.fn().mockResolvedValue({
        id: 'req-1',
        TotalAmount: 100,
        TotalAmountRemaining: 100,
        TotalAmountPaid: 0,
      }),
      find: jest.fn().mockResolvedValue(existingLinks),
      create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
      save: jest.fn().mockResolvedValue(undefined),
    } as any;
  }

  const payment: any = { id: 'pay-new' };

  it('rejects when prior installments + this slice exceed the request total', async () => {
    const svc = new PaymentLinkService();
    const manager = makeManager([
      { AmountFromReserved: 60, AmountFromAvailable: 0 },
    ]);
    await expect(
      svc.saveLinks(
        manager,
        payment,
        {
          Requests: [
            { RequestID: 'req-1', AmountFromReserved: 50, AmountFromAvailable: 0 },
          ],
        } as any,
        50,
      ),
    ).rejects.toThrow(/vượt tổng giá trị Tờ trình/);
  });

  it('allows slices that exactly fit the remaining request total', async () => {
    const svc = new PaymentLinkService();
    const manager = makeManager([
      { AmountFromReserved: 60, AmountFromAvailable: 0 },
    ]);
    await svc.saveLinks(
      manager,
      payment,
      {
        Requests: [
          { RequestID: 'req-1', AmountFromReserved: 40, AmountFromAvailable: 0 },
        ],
      } as any,
      40,
    );
    expect(manager.save).toHaveBeenCalled();
  });
});

describe('PaymentLinkService over-payment portion (ttnb#497)', () => {
  function makeManager(existingLinks: any[]) {
    return {
      findOne: jest.fn().mockResolvedValue({
        id: 'req-1',
        TotalAmount: 100,
        TotalAmountRemaining: 100,
        TotalAmountPaid: 0,
      }),
      find: jest.fn().mockResolvedValue(existingLinks),
      create: jest.fn().mockImplementation((_e: any, dto: any) => dto),
      save: jest.fn().mockResolvedValue(undefined),
    } as any;
  }

  it('allows AmountFromAvailable overage beyond the request total', async () => {
    const svc = new PaymentLinkService();
    const manager = makeManager([{ AmountFromReserved: 60, AmountFromAvailable: 0 }]);
    // Reserved cumulative reaches exactly 100; Available adds the overage.
    await svc.saveLinks(
      manager,
      { id: 'pay-over' } as any,
      {
        Requests: [
          { RequestID: 'req-1', AmountFromReserved: 40, AmountFromAvailable: 20 },
        ],
      } as any,
      60,
    );
    expect(manager.save).toHaveBeenCalled();
  });

  it('still rejects when cumulative Reserved alone exceeds the request total', async () => {
    const svc = new PaymentLinkService();
    const manager = makeManager([{ AmountFromReserved: 60, AmountFromAvailable: 0 }]);
    await expect(
      svc.saveLinks(
        manager,
        { id: 'pay-over2' } as any,
        {
          Requests: [
            { RequestID: 'req-1', AmountFromReserved: 50, AmountFromAvailable: 0 },
          ],
        } as any,
        50,
      ),
    ).rejects.toThrow(/Reserved từ các đợt thanh toán/);
  });
});
