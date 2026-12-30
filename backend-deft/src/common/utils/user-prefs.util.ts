import { PrismaService } from '../../prisma/prisma.service';

export interface UserPreferences {
  currency: string;
  notificationsEnabled: boolean;
}

export async function resolveUserPreferences(
  prisma: PrismaService,
  userId: string,
  provided?: Partial<UserPreferences>,
): Promise<UserPreferences> {
  if (
    provided &&
    typeof provided.currency === 'string' &&
    provided.currency.trim().length > 0 &&
    typeof provided.notificationsEnabled === 'boolean'
  ) {
    return {
      currency: provided.currency,
      notificationsEnabled: provided.notificationsEnabled,
    };
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true, notifications_enabled: true },
  });
  return {
    currency: user?.currency || 'VND',
    notificationsEnabled: user?.notifications_enabled ?? true,
  };
}

export async function resolveUserCurrency(
  prisma: PrismaService,
  userId: string,
  provided?: { currency?: string },
): Promise<string> {
  if (
    provided &&
    typeof provided.currency === 'string' &&
    provided.currency.trim().length > 0
  ) {
    return provided.currency;
  }
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { currency: true },
  });
  return user?.currency || 'VND';
}
