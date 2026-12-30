import { EventEmitter } from 'node:events';
import { Logger } from '@nestjs/common';
import { RequestLoggerMiddleware } from './request-logger.middleware';

function makeReqRes(options: {
  method?: string;
  path?: string;
  originalUrl?: string;
  headers?: Record<string, string>;
  statusCode?: number;
}) {
  const req: any = {
    method: options.method ?? 'GET',
    path: options.path ?? '/transactions',
    originalUrl: options.originalUrl ?? '/transactions?token=secret-query',
    headers: options.headers ?? { authorization: 'Bearer super-secret-jwt' },
  };
  const headersSet = new Map<string, string>();
  const res: any = new EventEmitter();
  res.statusCode = options.statusCode ?? 200;
  res.setHeader = jest.fn((key: string, val: string) => {
    headersSet.set(key, val);
  });
  return { req, res, headersSet };
}

describe('RequestLoggerMiddleware', () => {
  let middleware: RequestLoggerMiddleware;
  let logSpy: jest.SpyInstance;
  let warnSpy: jest.SpyInstance;

  beforeEach(() => {
    middleware = new RequestLoggerMiddleware();
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('generates X-Request-Id and logs structured JSON without query string or Authorization header (happy path)', () => {
    const { req, res, headersSet } = makeReqRes({});
    const next = jest.fn();

    middleware.use(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    const reqId = headersSet.get('X-Request-Id');
    expect(typeof reqId).toBe('string');
    expect(req.requestId).toBe(reqId);

    res.emit('finish');
    expect(logSpy).toHaveBeenCalledTimes(1);
    const logged = String(logSpy.mock.calls[0][0]);
    const parsed = JSON.parse(logged);
    expect(parsed).toMatchObject({
      reqId,
      method: 'GET',
      path: '/transactions',
      status: 200,
    });
    expect(typeof parsed.durationMs).toBe('number');
    expect(logged).not.toContain('secret-query');
    expect(logged).not.toContain('super-secret-jwt');
  });

  it('preserves valid incoming X-Request-Id and replaces unsafe values', () => {
    const safe = makeReqRes({ headers: { 'x-request-id': 'req_abc-123' } });
    middleware.use(safe.req, safe.res, jest.fn());
    expect(safe.headersSet.get('X-Request-Id')).toBe('req_abc-123');

    const unsafe = makeReqRes({ headers: { 'x-request-id': 'bad\r\nInjected: 1' } });
    middleware.use(unsafe.req, unsafe.res, jest.fn());
    expect(unsafe.headersSet.get('X-Request-Id')).not.toContain('bad');
    expect(unsafe.headersSet.get('X-Request-Id')).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });

  it('skips quiet 200 /health probes but logs 503 /health errors via warn', () => {
    const ok = makeReqRes({ path: '/health', statusCode: 200 });
    middleware.use(ok.req, ok.res, jest.fn());
    ok.res.emit('finish');
    expect(logSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();

    const fail = makeReqRes({ path: '/health', statusCode: 503 });
    middleware.use(fail.req, fail.res, jest.fn());
    fail.res.emit('finish');
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(warnSpy.mock.calls[0][0])).status).toBe(503);
  });

  it('logs slow requests (>= 500ms) via warn with slow: true', () => {
    let fakeNs = BigInt(1_000_000_000);
    jest.spyOn(process.hrtime, 'bigint').mockImplementation(() => fakeNs);

    const { req, res } = makeReqRes({ path: '/admin/overview', statusCode: 200 });
    middleware.use(req, res, jest.fn());
    fakeNs += BigInt(650_000_000); // 650ms
    res.emit('finish');

    expect(warnSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(String(warnSpy.mock.calls[0][0]));
    expect(parsed.slow).toBe(true);
    expect(parsed.durationMs).toBeGreaterThanOrEqual(500);
  });
});
