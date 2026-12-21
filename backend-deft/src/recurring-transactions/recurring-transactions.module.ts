import { Module } from '@nestjs/common';
import { RecurringTransactionsService } from './recurring-transactions.service';
import { RecurringTransactionsController } from './recurring-transactions.controller';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';

@Module({
  controllers: [RecurringTransactionsController],
  providers: [RecurringTransactionsService, BudgetAlertsService],
  exports: [RecurringTransactionsService],
})
export class RecurringTransactionsModule {}
