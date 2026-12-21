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
