import { Injectable, ForbiddenException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TURNSTILE_TIMEOUT_MS = 5000;

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);

  constructor(private configService: ConfigService) {}

  async verifyToken(token?: string, remoteIp?: string): Promise<void> {
    const secret = this.configService.get<string>('TURNSTILE_SECRET_KEY')?.trim();
    if (!secret) {
      return;
    }

    if (!token || !token.trim()) {
      throw new ForbiddenException('Thiếu mã xác thực Turnstile');
    }

    const body = new URLSearchParams({
      secret,
      response: token.trim(),
    });
    if (remoteIp) {
      body.set('remoteip', remoteIp);
    }

    try {
      const response = await fetch(TURNSTILE_VERIFY_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        signal: AbortSignal.timeout(TURNSTILE_TIMEOUT_MS),
      });

      if (!response.ok) {
        this.logger.warn(`Turnstile siteverify HTTP ${response.status}`);
        throw new ForbiddenException('Xác thực Turnstile thất bại');
      }

      const data = (await response.json()) as { success?: boolean };
      if (!data?.success) {
        throw new ForbiddenException('Mã xác thực Turnstile không hợp lệ hoặc đã hết hạn');
      }
    } catch (err) {
      if (err instanceof ForbiddenException) {
        throw err;
      }
      this.logger.warn(`Turnstile siteverify error: ${err instanceof Error ? err.message : String(err)}`);
      throw new ForbiddenException('Không thể xác thực Turnstile, vui lòng thử lại');
    }
  }
}
