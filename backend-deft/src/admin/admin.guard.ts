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

    // Re-read email from DB so renamed/deleted accounts lose admin access immediately.
    const dbUser = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });

    if (!dbUser || !isAdminEmail(dbUser.email, this.configService)) {
      throw new ForbiddenException('Bạn không có quyền truy cập trang quản trị');
    }

    return true;
  }
}
