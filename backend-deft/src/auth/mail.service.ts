import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FEEDBACK_CATEGORY_LABELS: Record<string, string> = {
  bug: 'Báo lỗi',
  ux: 'Giao diện / UX',
  feature: 'Đề xuất tính năng',
  other: 'Khác',
};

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
          ${escapeHtml(params.resetToken)}
        </div>
        <p style="margin:0;color:#64748b;font-size:13px;">
          Nếu bạn không yêu cầu thao tác này, vui lòng bỏ qua email.
        </p>
      </div>
    `.trim();

    return this.sendResendEmail({
      apiKey,
      from,
      to: params.to,
      subject: 'DEFT · Mã đặt lại mật khẩu',
      text,
      html,
      logLabel: 'Password reset email',
    });
  }

  /**
   * Sends a user feedback / bug report alert to FEEDBACK_NOTIFY_EMAIL when configured.
   * Strictly escapes all user-supplied fields and never throws so feedback persistence always succeeds.
   */
  async sendFeedbackAlertEmail(params: {
    feedbackId: string;
    category: string;
    message: string;
    pagePath?: string | null;
    platform: string;
    userEmail?: string | null;
    userName?: string | null;
  }): Promise<boolean> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY')?.trim();
    const notifyTo = this.configService.get<string>('FEEDBACK_NOTIFY_EMAIL')?.trim();
    if (!apiKey || !notifyTo) {
      return false;
    }

    const from =
      this.configService.get<string>('MAIL_FROM')?.trim() || 'DEFT <no-reply@deft.app>';
    const catLabel = FEEDBACK_CATEGORY_LABELS[params.category] || params.category;
    const senderLabel = [params.userName, params.userEmail].filter(Boolean).join(' — ') || 'Người dùng';
    const routeLabel = params.pagePath || '(không rõ)';

    const text = [
      `[DEFT Feedback] ${catLabel}`,
      `ID: ${params.feedbackId}`,
      `Người gửi: ${senderLabel}`,
      `Nền tảng: ${params.platform}`,
      `Trang: ${routeLabel}`,
      '',
      'Nội dung:',
      params.message,
    ].join('\n');

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;">
        <h2 style="margin:0 0 12px;color:#2f6fed;">DEFT · ${escapeHtml(catLabel)}</h2>
        <p style="margin:0 0 6px;font-size:13px;color:#475569;"><strong>ID:</strong> ${escapeHtml(params.feedbackId)}</p>
        <p style="margin:0 0 6px;font-size:13px;color:#475569;"><strong>Người gửi:</strong> ${escapeHtml(senderLabel)}</p>
        <p style="margin:0 0 6px;font-size:13px;color:#475569;"><strong>Nền tảng:</strong> ${escapeHtml(params.platform)} · <strong>Trang:</strong> ${escapeHtml(routeLabel)}</p>
        <div style="margin-top:14px;background:#f5f8fc;border:1px solid #e2eaf4;border-radius:10px;padding:14px;font-size:14px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(params.message)}</div>
      </div>
    `.trim();

    return this.sendResendEmail({
      apiKey,
      from,
      to: notifyTo,
      subject: `[DEFT ${catLabel}] Góp ý mới từ beta`,
      text,
      html,
      logLabel: 'Feedback alert email',
    });
  }

  private async sendResendEmail(params: {
    apiKey: string;
    from: string;
    to: string;
    subject: string;
    text: string;
    html: string;
    logLabel: string;
  }): Promise<boolean> {
    try {
      const response = await fetch(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: params.from,
          to: [params.to],
          subject: params.subject,
          text: params.text,
          html: params.html,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        this.logger.warn(`${params.logLabel} failed with status ${response.status}`);
        return false;
      }
      return true;
    } catch {
      this.logger.warn(`${params.logLabel} request failed due to network error`);
      return false;
    }
  }
}
