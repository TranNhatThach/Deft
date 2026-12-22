import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  /**
   * Sends a password reset email via Resend HTTP API when RESEND_API_KEY is configured.
   * Never logs raw tokens and never throws so auth responses stay uniform (anti-enumeration).
   */
  async sendPasswordResetEmail(params: {
    to: string;
    resetToken: string;
    expiresInMinutes?: number;
  }): Promise<boolean> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY')?.trim();
    if (!apiKey) {
      return false;
    }

    const from =
      this.configService.get<string>('MAIL_FROM')?.trim() || 'DEFT <no-reply@deft.app>';
    const ttl = params.expiresInMinutes ?? 30;
    const text = [
      'Xin chào,',
      '',
      'Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản DEFT.',
      `Mã đặt lại mật khẩu của bạn (hiệu lực ${ttl} phút):`,
      params.resetToken,
      '',
      'Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email.',
    ].join('\n');

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#2f6fed;">DEFT · Đặt lại mật khẩu</h2>
        <p style="margin:0 0 12px;line-height:1.5;">
          Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản DEFT.
          Mã dưới đây có hiệu lực trong <strong>${ttl} phút</strong>:
        </p>
        <div style="background:#f5f8fc;border:1px solid #e2eaf4;border-radius:10px;padding:12px 14px;font-family:monospace;font-size:13px;word-break:break-all;margin:0 0 16px;">
          ${params.resetToken}
        </div>
        <p style="margin:0;color:#64748b;font-size:13px;">
          Nếu bạn không yêu cầu thao tác này, vui lòng bỏ qua email.
        </p>
      </div>
    `.trim();

    try {
      const response = await fetch(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [params.to],
          subject: 'DEFT · Mã đặt lại mật khẩu',
          text,
          html,
        }),
      });

      if (!response.ok) {
        this.logger.warn(`Password reset email failed with status ${response.status}`);
        return false;
      }
      return true;
    } catch {
      this.logger.warn('Password reset email request failed due to network error');
      return false;
    }
  }
}
