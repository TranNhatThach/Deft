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
import { CurrentUser, UserPayload } from '../common/decorators/current-user.decorator';

@Controller('budget-periods')
export class BudgetPeriodsController {
  constructor(
    private budgetPeriodsService: BudgetPeriodsService,
    private budgetsService: BudgetsService,
    private wrappedService: WrappedService,
  ) {}

  @Get()
  async findAll(@CurrentUser() user: UserPayload) {
    return this.budgetPeriodsService.findAll(user.userId, user);
  }

  @Get('current')
  async getCurrent(@CurrentUser() user: UserPayload) {
    return this.budgetPeriodsService.getCurrent(user.userId, user);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.findOne(user.userId, id, user);
  }

  @Post()
  async create(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateBudgetPeriodDto,
  ) {
    return this.budgetPeriodsService.create(user.userId, dto, user);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateBudgetPeriodDto,
  ) {
    return this.budgetPeriodsService.update(user.userId, id, dto, user);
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
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.closePeriod(user.userId, id, user);
  }

  @Get(':id/budgets')
  async getBudgets(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.getBudgets(user.userId, id, user);
  }

  @Post(':id/budgets')
  async upsertBudget(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpsertBudgetDto,
  ) {
    return this.budgetsService.upsertBudget(user.userId, id, dto, user);
  }

  @Post(':id/copy-budgets')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async copyBudgets(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: CopyBudgetsDto,
  ) {
    return this.budgetPeriodsService.copyBudgetsFromPeriod(
      user.userId,
      id,
      dto.source_period_id,
      user,
    );
  }

  @Get(':id/summary')
  async getSummary(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.getSummary(user.userId, id, user);
  }

  @Get(':id/weekly-analytics')
  async getWeeklyAnalytics(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.budgetPeriodsService.getWeeklyAnalytics(user.userId, id, user);
  }

  @Get(':id/wrapped')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async getWrapped(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.wrappedService.getWrapped(user.userId, id, user);
  }
}
