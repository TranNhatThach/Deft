import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const { status, message } = this.resolveError(exception);

    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const errMsg = exception instanceof Error ? exception.message : String(exception);
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(`Unhandled exception (${status}): ${errMsg}`, stack);
    }

    response.status(status).json({
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
    });
  }

  private resolveError(exception: unknown): { status: number; message: unknown } {
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      const message =
        typeof res === 'object' && res !== null && 'message' in res
          ? (res as { message: unknown }).message
          : res;
      return { status: exception.getStatus(), message };
    }

    const code = (exception as { code?: string; meta?: { code?: string } })?.code;
    const metaCode = (exception as { meta?: { code?: string } })?.meta?.code;

    if (code === 'P2002') {
      return { status: HttpStatus.CONFLICT, message: 'Dữ liệu trùng lặp (duplication conflict)' };
    }
    if (code === 'P2025') {
      return { status: HttpStatus.NOT_FOUND, message: 'Tài nguyên không tồn tại' };
    }
    if (code === 'P2023') {
      return { status: HttpStatus.BAD_REQUEST, message: 'Định danh hoặc dữ liệu đầu vào không hợp lệ' };
    }
    if (code === 'P2003') {
      return { status: HttpStatus.BAD_REQUEST, message: 'Dữ liệu tham chiếu không hợp lệ' };
    }
    if (code === 'P2000') {
      return { status: HttpStatus.BAD_REQUEST, message: 'Dữ liệu vượt quá độ dài cho phép' };
    }
    if (code === '22003' || metaCode === '22003' || code === 'P2033') {
      return { status: HttpStatus.BAD_REQUEST, message: 'Giá trị số vượt quá giới hạn cho phép' };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Lỗi hệ thống nội bộ',
    };
  }
}
