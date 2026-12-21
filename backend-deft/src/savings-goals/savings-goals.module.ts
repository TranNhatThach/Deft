import { Module } from '@nestjs/common';
import { SavingsGoalsService } from './savings-goals.service';
import { SavingsGoalsController } from './savings-goals.controller';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';

@Module({
  controllers: [SavingsGoalsController],
  providers: [SavingsGoalsService, BudgetAlertsService],
  exports: [SavingsGoalsService],
})
export class SavingsGoalsModule {}
