import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import * as crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';

const SAFE_REQUEST_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const SLOW_REQUEST_MS = 500;

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const incoming = req.headers?.['x-request-id'];
    const rawId = typeof incoming === 'string' ? incoming.trim() : '';
    const reqId = SAFE_REQUEST_ID_RE.test(rawId) ? rawId : crypto.randomUUID();

    (req as Request & { requestId?: string }).requestId = reqId;
    if (typeof res.setHeader === 'function') {
      res.setHeader('X-Request-Id', reqId);
    }

    const startNs = process.hrtime.bigint();
    const method = req.method;
    const path = req.path || (req.originalUrl || '').split('?')[0] || '/';

    res.on('finish', () => {
      const durationMs = Math.round(Number(process.hrtime.bigint() - startNs) / 1e6);
      const status = res.statusCode;

      // Skip quiet 200 health probes to keep logs readable
      if (path === '/health' && status < 400 && durationMs < SLOW_REQUEST_MS) {
        return;
      }

      const slow = durationMs >= SLOW_REQUEST_MS;
      const payload = JSON.stringify({
        reqId,
        method,
        path,
        status,
        durationMs,
        ...(slow ? { slow: true } : {}),
      });

      if (status >= 500 || slow) {
        this.logger.warn(payload);
      } else {
        this.logger.log(payload);
      }
    });

    next();
  }
}
