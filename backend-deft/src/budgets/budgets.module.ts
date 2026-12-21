import { Module } from '@nestjs/common';
import { BudgetsService } from './budgets.service';
import { BudgetsController } from './budgets.controller';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';

@Module({
  controllers: [BudgetsController],
  providers: [BudgetsService, BudgetAlertsService],
  exports: [BudgetsService, BudgetAlertsService],
})
export class BudgetsModule {}
