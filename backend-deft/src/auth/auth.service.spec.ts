import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { TurnstileService } from './turnstile.service';
import { MailService } from './mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { PRIVACY_POLICY_VERSION } from '../common/constants';

describe('AuthService & TurnstileService', () => {
  let service: AuthService;
  let prismaMock: any;
  let jwtMock: any;
  let turnstileMock: any;
  let mailMock: any;
  let configValues: Record<string, string>;

  beforeEach(async () => {
    configValues = {
      JWT_ACCESS_SECRET: 'test-access-secret-value-at-least-32-chars',
      JWT_REFRESH_SECRET: 'test-refresh-secret-value-at-least-32-chars',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '24h',
    };

    prismaMock = {
      $transaction: jest.fn(async (fn: any) => fn(prismaMock)),
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      category: {
        createMany: jest.fn(),
      },
      refreshToken: {
        create: jest.fn(),
        findFirst: jest.fn(),
        updateMany: jest.fn(),
      },
      passwordResetToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
    };

    jwtMock = { sign: jest.fn().mockReturnValue('mock_access_token') };
    turnstileMock = { verifyToken: jest.fn().mockResolvedValue(undefined) };
    mailMock = { sendPasswordResetEmail: jest.fn().mockResolvedValue(false) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtMock },
        { provide: TurnstileService, useValue: turnstileMock },
        { provide: MailService, useValue: mailMock },
        {
          provide: ConfigService,
          useValue: { get: jest.fn((key: string) => configValues[key]) },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    const validDto: RegisterDto = {
      email: '  Test@Example.COM  ',
      password: 'Password1!',
      display_name: '  Test User  ',
      accepted_terms: true,
    };

    it('creates user, consent fields, 7 default categories, and refresh token atomically (happy path)', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockImplementation(({ data }: any) =>
        Promise.resolve({
          id: 'u-1',
          ...data,
          notifications_enabled: true,
          created_at: new Date(),
          updated_at: new Date(),
        }),
      );

      const res = await service.register(validDto, '1.2.3.4');

      expect(turnstileMock.verifyToken).toHaveBeenCalledWith(undefined, '1.2.3.4');
      expect(prismaMock.$transaction).toHaveBeenCalled();
      expect(res.user.email).toBe('test@example.com');
      expect(res.user.display_name).toBe('Test User');
      expect(res.user.privacy_policy_version).toBe(PRIVACY_POLICY_VERSION);
      expect(res.user.consent_accepted_at).toBeTruthy();
      expect(prismaMock.category.createMany).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.arrayContaining([expect.objectContaining({ name: 'Ăn uống' })]) }),
      );
      expect(prismaMock.refreshToken.create).toHaveBeenCalled();
    });

    it('throws ConflictException if email already registered', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: 'existing' });
      await expect(service.register(validDto)).rejects.toThrow(ConflictException);
    });

    it('rejects weak password and accepted_terms=false via DTO validation', async () => {
      const weak = plainToInstance(RegisterDto, {
        email: 'a@b.com',
        password: 'weakpassword',
        display_name: 'A',
        accepted_terms: false,
      });
      const errors = await validate(weak);
      const props = errors.map((e) => e.property);
      expect(props).toEqual(expect.arrayContaining(['password', 'display_name', 'accepted_terms']));
    });

    it('respects Turnstile rejection before creating user', async () => {
      turnstileMock.verifyToken.mockRejectedValue(new ForbiddenException('Invalid Turnstile'));
      await expect(service.register(validDto)).rejects.toThrow(ForbiddenException);
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns tokens using configured JWT_REFRESH_EXPIRES_IN (happy path)', async () => {
      const hash = await bcrypt.hash('StrongPass1!', 10);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'u-1',
        email: 'test@example.com',
        password_hash: hash,
        display_name: 'Test',
        currency: 'VND',
        notifications_enabled: true,
        consent_accepted_at: null,
        privacy_policy_version: null,
        created_at: new Date(),
        updated_at: new Date(),
      });

      const before = Date.now();
      const res = await service.login({ email: 'TEST@example.com', password: 'StrongPass1!' });
      const after = Date.now();

      expect(res.access_token).toBe('mock_access_token');
      const createdAtMs = prismaMock.refreshToken.create.mock.calls[0][0].data.expires_at.getTime();
      expect(createdAtMs).toBeGreaterThanOrEqual(before + 23 * 3600 * 1000);
      expect(createdAtMs).toBeLessThanOrEqual(after + 25 * 3600 * 1000);
    });

    it('rejects unknown email and wrong password', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      await expect(service.login({ email: 'x@y.com', password: 'Password1!' })).rejects.toThrow(
        UnauthorizedException,
      );

      const hash = await bcrypt.hash('CorrectPass1!', 10);
      prismaMock.user.findUnique.mockResolvedValue({ id: 'u-1', email: 'x@y.com', password_hash: hash });
      await expect(service.login({ email: 'x@y.com', password: 'WrongPass1!' })).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('refresh & logout', () => {
    it('rotates token atomically when conditional updateMany returns count=1 (happy path)', async () => {
      prismaMock.refreshToken.findFirst.mockResolvedValue({
        id: 'rt-1',
        user_id: 'u-1',
        expires_at: new Date(Date.now() + 60000),
        user: { id: 'u-1', email: 'a@deft.app' },
      });
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 1 });

      const res = await service.refresh({ refresh_token: 'raw-token' });
      expect(res.access_token).toBe('mock_access_token');
      expect(res.refresh_token).toBeTruthy();
      expect(prismaMock.$transaction).toHaveBeenCalled();
    });

    it('blocks concurrent double-mint race when conditional updateMany returns count=0', async () => {
      prismaMock.refreshToken.findFirst.mockResolvedValue({
        id: 'rt-1',
        user_id: 'u-1',
        expires_at: new Date(Date.now() + 60000),
        user: { id: 'u-1', email: 'a@deft.app' },
      });
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.refresh({ refresh_token: 'raw-token' })).rejects.toThrow(UnauthorizedException);
      expect(prismaMock.refreshToken.create).not.toHaveBeenCalled();
    });

    it('revokes ALL active sessions when a previously revoked refresh token is replayed (reuse detection)', async () => {
      prismaMock.refreshToken.findFirst.mockResolvedValue({
        id: 'rt-reused',
        user_id: 'u-victim',
        revoked_at: new Date(Date.now() - 5000),
        expires_at: new Date(Date.now() + 60000),
        user: { id: 'u-victim', email: 'victim@deft.app' },
      });
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 2 });

      await expect(service.refresh({ refresh_token: 'stolen-old-token' })).rejects.toThrow(
        UnauthorizedException,
      );
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { user_id: 'u-victim', revoked_at: null },
        }),
      );
      expect(prismaMock.refreshToken.create).not.toHaveBeenCalled();
    });

    it('revokes expired refresh token and throws UnauthorizedException', async () => {
      prismaMock.refreshToken.findFirst.mockResolvedValue({
        id: 'rt-exp',
        user_id: 'u-1',
        expires_at: new Date(Date.now() - 1000),
        user: { id: 'u-1', email: 'a@deft.app' },
      });

      await expect(service.refresh({ refresh_token: 'expired-token' })).rejects.toThrow(UnauthorizedException);
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'rt-exp', revoked_at: null } }),
      );
    });

    it('logout revokes matching token hash idempotently', async () => {
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 1 });
      await service.logout({ refresh_token: 'token-to-revoke' });
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalled();
    });
  });

  describe('changePassword', () => {
    it('updates hash and revokes all active refresh tokens atomically (happy path)', async () => {
      const oldHash = await bcrypt.hash('OldPass1!', 10);
      prismaMock.user.findUnique.mockResolvedValue({ id: 'u-1', password_hash: oldHash });

      await service.changePassword('u-1', { current_password: 'OldPass1!', new_password: 'NewPass2@' });

      expect(prismaMock.user.update).toHaveBeenCalled();
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { user_id: 'u-1', revoked_at: null } }),
      );
    });

    it('rejects wrong current password, reused password, and weak DTO password', async () => {
      const oldHash = await bcrypt.hash('OldPass1!', 10);
      prismaMock.user.findUnique.mockResolvedValue({ id: 'u-1', password_hash: oldHash });

      await expect(
        service.changePassword('u-1', { current_password: 'Wrong1!', new_password: 'NewPass2@' }),
      ).rejects.toThrow(UnauthorizedException);

      await expect(
        service.changePassword('u-1', { current_password: 'OldPass1!', new_password: 'OldPass1!' }),
      ).rejects.toThrow(BadRequestException);

      const weakDto = plainToInstance(ChangePasswordDto, {
        current_password: 'OldPass1!',
        new_password: 'short',
      });
      const errors = await validate(weakDto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('forgotPassword & resetPassword', () => {
    it('returns uniform message without leaking email existence and hides dev token by default (fail-closed)', async () => {
      configValues.NODE_ENV = 'development';
      prismaMock.user.findUnique.mockResolvedValue(null);
      const missingRes = await service.forgotPassword({ email: 'nobody@deft.app' });
      expect(missingRes.dev_reset_token).toBeUndefined();

      prismaMock.user.findUnique.mockResolvedValue({ id: 'u-1', email: 'real@deft.app' });
      prismaMock.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.passwordResetToken.create.mockResolvedValue({ id: 'prt-1' });
      const defaultDevRes = await service.forgotPassword({ email: 'REAL@deft.app' });
      expect(defaultDevRes.message).toBe(missingRes.message);
      expect(defaultDevRes.dev_reset_token).toBeUndefined();
      expect(prismaMock.passwordResetToken.create).toHaveBeenCalled();

      configValues.ALLOW_DEV_RESET_TOKEN = 'true';
      const optInRes = await service.forgotPassword({ email: 'REAL@deft.app' });
      expect(optInRes.dev_reset_token).toBeTruthy();
    });

    it('never exposes dev_reset_token in production/staging/unset NODE_ENV or when Resend succeeds', async () => {
      configValues.ALLOW_DEV_RESET_TOKEN = 'true';
      prismaMock.user.findUnique.mockResolvedValue({ id: 'u-1', email: 'real@deft.app' });
      prismaMock.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.passwordResetToken.create.mockResolvedValue({ id: 'prt-1' });

      for (const env of ['production', 'Production', 'staging', '']) {
        configValues.NODE_ENV = env;
        const res = await service.forgotPassword({ email: 'real@deft.app' });
        expect(res.dev_reset_token).toBeUndefined();
      }
      expect(mailMock.sendPasswordResetEmail).toHaveBeenCalledWith(
        expect.objectContaining({ to: 'real@deft.app', expiresInMinutes: 30 }),
      );

      configValues.NODE_ENV = 'development';
      mailMock.sendPasswordResetEmail.mockResolvedValueOnce(true);
      const sentRes = await service.forgotPassword({ email: 'real@deft.app' });
      expect(sentRes.dev_reset_token).toBeUndefined();
    });

    it('resets password atomically and revokes all refresh tokens', async () => {
      prismaMock.passwordResetToken.findUnique.mockResolvedValue({
        id: 'prt-1',
        user_id: 'u-1',
        expires_at: new Date(Date.now() + 60000),
        used_at: null,
      });
      prismaMock.passwordResetToken.updateMany.mockResolvedValue({ count: 1 });

      await service.resetPassword({ token: 'valid-token-123456', new_password: 'NewStrong1!' });
      expect(prismaMock.user.update).toHaveBeenCalled();
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { user_id: 'u-1', revoked_at: null } }),
      );
    });

    it('rejects expired or already-used reset token', async () => {
      prismaMock.passwordResetToken.findUnique.mockResolvedValue(null);
      await expect(
        service.resetPassword({ token: 'invalid-token', new_password: 'NewStrong1!' }),
      ).rejects.toThrow(UnauthorizedException);

      prismaMock.passwordResetToken.findUnique.mockResolvedValue({
        id: 'prt-1',
        user_id: 'u-1',
        expires_at: new Date(Date.now() + 60000),
        used_at: null,
      });
      prismaMock.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
      await expect(
        service.resetPassword({ token: 'reused-token', new_password: 'NewStrong1!' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('TurnstileService', () => {
    it('skips cleanly when TURNSTILE_SECRET_KEY is unset', async () => {
      const svc = new TurnstileService({ get: jest.fn().mockReturnValue('') } as unknown as ConfigService);
      await expect(svc.verifyToken(undefined)).resolves.toBeUndefined();
    });

    it('fails closed with 403 when secret is set and token is missing', async () => {
      const svc = new TurnstileService({
        get: jest.fn().mockReturnValue('turnstile-secret'),
      } as unknown as ConfigService);
      await expect(svc.verifyToken('')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('MailService', () => {
    it('skips cleanly when RESEND_API_KEY is unset and handles network errors without throwing', async () => {
      const noKeyMail = new MailService({ get: jest.fn().mockReturnValue('') } as unknown as ConfigService);
      await expect(
        noKeyMail.sendPasswordResetEmail({ to: 'a@b.com', resetToken: 'tok-123' }),
      ).resolves.toBe(false);

      const originalFetch = global.fetch;
      try {
        global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 } as Response);
        const okMail = new MailService({
          get: jest.fn((k: string) => (k === 'RESEND_API_KEY' ? 're_test_123' : 'DEFT <no-reply@deft.app>')),
        } as unknown as ConfigService);
        await expect(
          okMail.sendPasswordResetEmail({ to: 'a@b.com', resetToken: 'tok-123' }),
        ).resolves.toBe(true);
        expect(global.fetch).toHaveBeenCalledWith(
          'https://api.resend.com/emails',
          expect.objectContaining({ method: 'POST' }),
        );

        global.fetch = jest.fn().mockRejectedValue(new Error('network down'));
        await expect(
          okMail.sendPasswordResetEmail({ to: 'a@b.com', resetToken: 'tok-123' }),
        ).resolves.toBe(false);
      } finally {
        global.fetch = originalFetch;
      }
    });
  });
});
