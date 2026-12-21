import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request, Response } from 'express';

@Injectable()
export class PrivateCacheInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const path = request?.path || request?.url || '';

    // Always disable CDN/proxy caching on authenticated routes and token-issuing auth endpoints
    if (response && typeof response.setHeader === 'function' && path !== '/health') {
      response.setHeader('Cache-Control', 'private, no-store');
      response.setHeader('Vary', 'Authorization, Origin');
    }

    return next.handle();
  }
}
