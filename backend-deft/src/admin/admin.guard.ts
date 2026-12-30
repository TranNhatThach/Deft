import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { isAdminEmail } from './admin.util';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId: string | undefined = request.user?.userId;

    if (!userId) {
      throw new UnauthorizedException('Chưa xác thực người dùng');
    }

    let email: string | undefined =
      typeof request.user?.email === 'string' && request.user.email.trim().length > 0
        ? request.user.email
        : undefined;

    if (!email) {
      // Fallback DB lookup when request.user does not carry email (e.g. legacy guards/tests).
      const dbUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      email = dbUser?.email;
    }

    if (!email || !isAdminEmail(email, this.configService)) {
      throw new ForbiddenException('Bạn không có quyền truy cập trang quản trị');
    }

    return true;
  }
}
