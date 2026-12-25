import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { BudgetPeriodsService } from './budget-periods.service';
import { WrappedService } from './wrapped.service';
import { BudgetsService } from '../budgets/budgets.service';
import { CreateBudgetPeriodDto } from './dto/create-budget-period.dto';
import { UpdateBudgetPeriodDto } from './dto/update-budget-period.dto';
import { CopyBudgetsDto } from './dto/copy-budgets.dto';
import { UpsertBudgetDto } from '../budgets/dto/upsert-budget.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('budget-periods')
export class BudgetPeriodsController {
  constructor(
    private budgetPeriodsService: BudgetPeriodsService,
    private budgetsService: BudgetsService,
    private wrappedService: WrappedService,
  ) {}

  @Get()
  async findAll(@CurrentUser('userId') userId: string) {
    return this.budgetPeriodsService.findAll(userId);
  }

  @Get('current')
  async getCurrent(@CurrentUser('userId') userId: string) {
    return this.budgetPeriodsService.getCurrent(userId);
  }

  @Get(':id')
  async findOne(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.findOne(userId, id);
  }

  @Post()
  async create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateBudgetPeriodDto,
  ) {
    return this.budgetPeriodsService.create(userId, dto);
  }

  @Patch(':id')
  async update(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateBudgetPeriodDto,
  ) {
    return this.budgetPeriodsService.update(userId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    await this.budgetPeriodsService.remove(userId, id);
  }

  @Patch(':id/close')
  async closePeriod(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.closePeriod(userId, id);
  }

  @Get(':id/budgets')
  async getBudgets(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.getBudgets(userId, id);
  }

  @Post(':id/budgets')
  async upsertBudget(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpsertBudgetDto,
  ) {
    return this.budgetsService.upsertBudget(userId, id, dto);
  }

  @Post(':id/copy-budgets')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async copyBudgets(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: CopyBudgetsDto,
  ) {
    return this.budgetPeriodsService.copyBudgetsFromPeriod(userId, id, dto.source_period_id);
  }

  @Get(':id/summary')
  async getSummary(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.getSummary(userId, id);
  }

  @Get(':id/weekly-analytics')
  async getWeeklyAnalytics(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.getWeeklyAnalytics(userId, id);
  }

  @Get(':id/wrapped')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async getWrapped(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.wrappedService.getWrapped(userId, id);
  }
}
