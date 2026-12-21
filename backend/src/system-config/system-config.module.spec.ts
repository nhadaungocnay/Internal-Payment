import 'reflect-metadata';

describe('SystemConfigModule test-data registration (ttnb#484)', () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    jest.resetModules();
  });

  function loadControllers(): any[] {
    let controllers: any[] = [];
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('./system-config.module');
      controllers = Reflect.getMetadata('controllers', mod.SystemConfigModule) || [];
    });
    return controllers;
  }

  function loadProviders(): any[] {
    let providers: any[] = [];
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('./system-config.module');
      providers = Reflect.getMetadata('providers', mod.SystemConfigModule) || [];
    });
    return providers;
  }

  it('registers TestDataController outside production', () => {
    process.env.NODE_ENV = 'test';
    expect(loadControllers().some((c: any) => c.name === 'TestDataController')).toBe(true);
    expect(loadProviders().some((c: any) => c.name === 'TestDataService')).toBe(true);
  });

  it('does not register test-data in production', () => {
    process.env.NODE_ENV = 'production';
    expect(loadControllers().some((c: any) => c.name === 'TestDataController')).toBe(false);
    expect(loadProviders().some((c: any) => c.name === 'TestDataService')).toBe(false);
    expect(loadControllers().some((c: any) => c.name === 'SystemConfigController')).toBe(true);
  });
});
