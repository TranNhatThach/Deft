import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { TurnstileService } from './turnstile.service';
import { MailService } from './mail.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { getJwtSecret, parseDurationToMs } from '../config/env.validation';
import { PRIVACY_POLICY_VERSION } from '../common/constants';
import { isAdminEmail } from '../admin/admin.util';

const DEFAULT_REFRESH_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes
// Precomputed valid bcrypt (cost 10) hash used to equalize login latency for unknown emails.
const DUMMY_PASSWORD_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8hN6L3bJ7tF7zE4uM7H0z4i4p1k5yK';

const DEFAULT_CATEGORIES = [
  { name: 'Ăn uống', icon: 'utensils', type: 'expense' as const },
  { name: 'Di chuyển', icon: 'car', type: 'expense' as const },
  { name: 'Mua sắm', icon: 'shopping-bag', type: 'expense' as const },
  { name: 'Giải trí', icon: 'gamepad-2', type: 'expense' as const },
  { name: 'Hóa đơn', icon: 'receipt', type: 'expense' as const },
  { name: 'Lương', icon: 'wallet', type: 'income' as const },
  { name: 'Thu nhập khác', icon: 'trending-up', type: 'income' as const },
];

type AuthUserRecord = {
  id: string;
  email: string;
  display_name: string;
  currency: string;
  notifications_enabled?: boolean;
  ui_preferences?: unknown;
  consent_accepted_at?: Date | null;
  privacy_policy_version?: string | null;
  created_at: Date;
  updated_at: Date;
};

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private turnstileService: TurnstileService,
    private mailService: MailService,
  ) {}

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private serializeUser(user: AuthUserRecord) {
    return {
      id: user.id,
      email: user.email,
      display_name: user.display_name,
      currency: user.currency,
      notifications_enabled: user.notifications_enabled ?? true,
      is_admin: isAdminEmail(user.email, this.configService),
      ui_preferences: user.ui_preferences ?? null,
      consent_accepted_at: user.consent_accepted_at ? user.consent_accepted_at.toISOString() : null,
      privacy_policy_version: user.privacy_policy_version ?? null,
      created_at: user.created_at.toISOString(),
      updated_at: user.updated_at.toISOString(),
    };
  }

  private async issueTokenPair(
    db: Prisma.TransactionClient | PrismaService,
    userId: string,
    email: string,
  ) {
    const accessSecret = getJwtSecret(this.configService, 'JWT_ACCESS_SECRET');
    const accessExpiresIn = this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '15m';
    const refreshTtlMs = parseDurationToMs(
      this.configService.get<string>('JWT_REFRESH_EXPIRES_IN'),
      DEFAULT_REFRESH_MS,
    );

    const access_token = this.jwtService.sign(
      { sub: userId, email },
      { secret: accessSecret, expiresIn: accessExpiresIn },
    );

    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + refreshTtlMs);

    await db.refreshToken.create({
      data: {
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
      },
    });

    return { access_token, refresh_token: rawRefreshToken };
  }

  async register(dto: RegisterDto, remoteIp?: string) {
    await this.turnstileService.verifyToken(dto.turnstile_token, remoteIp);

    const email = dto.email.trim().toLowerCase();
    const displayName = dto.display_name.trim();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Email đã được đăng ký');
    }

    const password_hash = await bcrypt.hash(dto.password, 10);
    const consentAt = new Date();

    const { user, tokens } = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          email,
          password_hash,
          display_name: displayName,
          currency: 'VND',
          consent_accepted_at: consentAt,
          privacy_policy_version: PRIVACY_POLICY_VERSION,
        },
        select: {
          id: true,
          email: true,
          display_name: true,
          currency: true,
          notifications_enabled: true,
          ui_preferences: true,
          consent_accepted_at: true,
          privacy_policy_version: true,
          created_at: true,
          updated_at: true,
        },
      });

      await tx.category.createMany({
        data: DEFAULT_CATEGORIES.map((c) => ({
          user_id: createdUser.id,
          name: c.name,
          icon: c.icon,
          type: c.type,
        })),
      });

      const issued = await this.issueTokenPair(tx, createdUser.id, createdUser.email);
      return { user: createdUser, tokens: issued };
    });

    return { ...tokens, user: this.serializeUser(user) };
  }

  async login(dto: LoginDto, remoteIp?: string) {
    await this.turnstileService.verifyToken(dto.turnstile_token, remoteIp);

    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    if (!user) {
      await bcrypt.compare(dto.password, DUMMY_PASSWORD_HASH);
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password_hash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const tokens = await this.issueTokenPair(this.prisma, user.id, user.email);
    return { ...tokens, user: this.serializeUser(user) };
  }

  async refresh(dto: RefreshTokenDto) {
    const tokenHash = this.hashToken(dto.refresh_token);
    const now = new Date();

    const storedToken = await this.prisma.refreshToken.findFirst({
      where: { token_hash: tokenHash },
      include: { user: { select: { id: true, email: true } } },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã bị vô hiệu hóa');
    }

    // Reuse detection: an already-revoked token being replayed indicates potential theft.
    // Revoke all remaining active sessions for this user immediately.
    if (storedToken.revoked_at) {
      await this.prisma.refreshToken.updateMany({
        where: { user_id: storedToken.user_id, revoked_at: null },
        data: { revoked_at: now },
      });
      throw new UnauthorizedException('Phát hiện tái sử dụng phiên cũ, toàn bộ phiên đã bị thu hồi');
    }

    if (now >= storedToken.expires_at) {
      await this.prisma.refreshToken.updateMany({
        where: { id: storedToken.id, revoked_at: null },
        data: { revoked_at: now },
      });
      throw new UnauthorizedException('Refresh token đã hết hạn');
    }

    return this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: {
          id: storedToken.id,
          revoked_at: null,
          expires_at: { gt: now },
        },
        data: { revoked_at: now },
      });

      if (revoked.count !== 1) {
        throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã được sử dụng');
      }

      return this.issueTokenPair(tx, storedToken.user_id, storedToken.user.email);
    });
  }

  async logout(dto: RefreshTokenDto) {
    const tokenHash = this.hashToken(dto.refresh_token);
    await this.prisma.refreshToken.updateMany({
      where: { token_hash: tokenHash, revoked_at: null },
      data: { revoked_at: new Date() },
    });
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, password_hash: true },
    });
    if (!user) {
      throw new UnauthorizedException('Người dùng không tồn tại');
    }

    const isCurrentValid = await bcrypt.compare(dto.current_password, user.password_hash);
    if (!isCurrentValid) {
      throw new UnauthorizedException('Mật khẩu hiện tại không chính xác');
    }
    if (dto.new_password === dto.current_password) {
      throw new BadRequestException('Mật khẩu mới phải khác mật khẩu hiện tại');
    }

    const newHash = await bcrypt.hash(dto.new_password, 10);
    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { password_hash: newHash },
      });
      await tx.refreshToken.updateMany({
        where: { user_id: userId, revoked_at: null },
        data: { revoked_at: now },
      });
    });
  }

  /**
   * Always returns a generic success message to prevent email enumeration.
   * Fail-closed: NEVER exposes `dev_reset_token` unless NODE_ENV is explicitly
   * `development` or `test`, `ALLOW_DEV_RESET_TOKEN=true` is opted in, and email was not sent.
   */
  async forgotPassword(dto: ForgotPasswordDto, remoteIp?: string) {
    await this.turnstileService.verifyToken(dto.turnstile_token, remoteIp);

    const genericMessage =
      'Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được tạo.';
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!user) {
      return { message: genericMessage };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS);

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: { user_id: user.id, used_at: null },
        data: { used_at: new Date() },
      });
      await tx.passwordResetToken.create({
        data: {
          user_id: user.id,
          token_hash: tokenHash,
          expires_at: expiresAt,
        },
      });
    });

    const emailSent = await this.mailService.sendPasswordResetEmail({
      to: email,
      resetToken: rawToken,
      expiresInMinutes: Math.round(PASSWORD_RESET_TTL_MS / 60000),
    });

    const nodeEnv = (this.configService.get<string>('NODE_ENV') || '').trim().toLowerCase();
    const allowDevToken =
      (this.configService.get<string>('ALLOW_DEV_RESET_TOKEN') || '').trim().toLowerCase() === 'true';
    const canExposeDevToken =
      allowDevToken && (nodeEnv === 'development' || nodeEnv === 'test') && !emailSent;

    return {
      message: genericMessage,
      ...(canExposeDevToken ? { dev_reset_token: rawToken } : {}),
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = this.hashToken(dto.token.trim());
    const now = new Date();

    const record = await this.prisma.passwordResetToken.findUnique({
      where: { token_hash: tokenHash },
      select: { id: true, user_id: true, expires_at: true, used_at: true },
    });

    if (!record || record.used_at || now >= record.expires_at) {
      throw new UnauthorizedException('Token đặt lại mật khẩu không hợp lệ hoặc đã hết hạn');
    }

    const newHash = await bcrypt.hash(dto.new_password, 10);

    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: record.id,
          used_at: null,
          expires_at: { gt: now },
        },
        data: { used_at: now },
      });

      if (consumed.count !== 1) {
        throw new UnauthorizedException('Token đặt lại mật khẩu đã được sử dụng');
      }

      await tx.user.update({
        where: { id: record.user_id },
        data: { password_hash: newHash },
      });

      await tx.refreshToken.updateMany({
        where: { user_id: record.user_id, revoked_at: null },
        data: { revoked_at: now },
      });
    });
  }
}
