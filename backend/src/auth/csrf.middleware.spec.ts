import { csrfCookieMiddleware } from './csrf.middleware';

describe('csrfCookieMiddleware (ttnb#479)', () => {
  function run(req: any) {
    const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    const next = jest.fn();
    csrfCookieMiddleware(req, res, next);
    return { res, next };
  }

  it('blocks cookie-authenticated mutation without header', () => {
    const { res, next } = run({
      method: 'POST',
      path: '/v1/payments',
      headers: {},
      cookies: { access_token: 'a', csrf_token: 'tok' },
    });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows matching double-submit header', () => {
    const { next } = run({
      method: 'POST',
      path: '/v1/payments',
      headers: { 'x-csrf-token': 'tok' },
      cookies: { access_token: 'a', csrf_token: 'tok' },
    });
    expect(next).toHaveBeenCalled();
  });

  it('allows bearer clients, safe methods and /auth/* endpoints', () => {
    expect(
      run({
        method: 'POST',
        path: '/v1/payments',
        headers: { authorization: 'Bearer x' },
        cookies: { access_token: 'a' },
      }).next,
    ).toHaveBeenCalled();
    expect(
      run({
        method: 'GET',
        path: '/v1/payments',
        headers: {},
        cookies: { access_token: 'a' },
      }).next,
    ).toHaveBeenCalled();
    expect(
      run({
        method: 'POST',
        path: '/auth/refresh',
        headers: {},
        cookies: { refresh_token: 'r', access_token: 'a' },
      }).next,
    ).toHaveBeenCalled();
    expect(
      run({
        method: 'POST',
        path: '/v1/auth/refresh',
        headers: {},
        cookies: { refresh_token: 'r', access_token: 'a' },
      }).next,
    ).toHaveBeenCalled();
  });
});
