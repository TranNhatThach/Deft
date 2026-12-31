import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { ActivityModule } from './activity/activity.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CategoriesModule } from './categories/categories.module';
import { BudgetPeriodsModule } from './budget-periods/budget-periods.module';
import { BudgetsModule } from './budgets/budgets.module';
import { TransactionsModule } from './transactions/transactions.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SavingsGoalsModule } from './savings-goals/savings-goals.module';
import { RecurringTransactionsModule } from './recurring-transactions/recurring-transactions.module';
import { FeedbackModule } from './feedback/feedback.module';
import { AdminModule } from './admin/admin.module';
import { ThemesModule } from './themes/themes.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { PrivateCacheInterceptor } from './common/interceptors/private-cache.interceptor';
import { SecurityHeadersMiddleware } from './common/middleware/security-headers.middleware';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { validateEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: Number(configService.get<string | number>('THROTTLE_TTL')) || 60000,
          limit: Number(configService.get<string | number>('THROTTLE_LIMIT')) || 100,
        },
      ],
    }),
    PrismaModule,
    ActivityModule,
    HealthModule,
    AuthModule,
    UsersModule,
    CategoriesModule,
    BudgetPeriodsModule,
    BudgetsModule,
    TransactionsModule,
    NotificationsModule,
    SavingsGoalsModule,
    RecurringTransactionsModule,
    FeedbackModule,
    AdminModule,
    ThemesModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: PrivateCacheInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestLoggerMiddleware, SecurityHeadersMiddleware).forRoutes('*');
  }
}
