import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transactions.controller';
import { IncomesController } from './incomes.controller';
import { BudgetAlertsService } from '../common/services/budget-alerts.service';

@Module({
  controllers: [TransactionsController, IncomesController],
  providers: [TransactionsService, BudgetAlertsService],
  exports: [TransactionsService],
})
export class TransactionsModule {}
