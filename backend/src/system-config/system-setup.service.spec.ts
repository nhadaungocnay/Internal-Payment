import { ForbiddenException } from '@nestjs/common';
import { SystemSetupService } from './system-setup.service';

describe('SystemSetupService ALLOW_SETUP gate (ttnb#417)', () => {
  const original = process.env.ALLOW_SETUP;

  afterEach(() => {
    if (original === undefined) delete process.env.ALLOW_SETUP;
    else process.env.ALLOW_SETUP = original;
  });

  it('rejects initialize when ALLOW_SETUP is not true', async () => {
    delete process.env.ALLOW_SETUP;
    const service = new SystemSetupService({} as any, {} as any, {} as any);
    await expect(
      service.executeSetup({
        companyName: 'X',
        defaultCurrency: 'VND',
        adminUsername: 'admin',
        adminPassword: 'Admin@123',
        adminEmail: 'a@example.com',
      } as any),
    ).rejects.toThrow(ForbiddenException);
  });
});
