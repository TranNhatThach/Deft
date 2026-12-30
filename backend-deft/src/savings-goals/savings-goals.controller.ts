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
import { SavingsGoalsService } from './savings-goals.service';
import { CreateSavingsGoalDto } from './dto/create-savings-goal.dto';
import { UpdateSavingsGoalDto } from './dto/update-savings-goal.dto';
import { TopUpSavingsGoalDto } from './dto/top-up-savings-goal.dto';
import { WithdrawSavingsGoalDto } from './dto/withdraw-savings-goal.dto';
import { CurrentUser, UserPayload } from '../common/decorators/current-user.decorator';

@Controller('savings-goals')
export class SavingsGoalsController {
  constructor(private savingsGoalsService: SavingsGoalsService) {}

  @Get()
  async findAll(@CurrentUser() user: UserPayload) {
    return this.savingsGoalsService.findAll(user.userId, user);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.savingsGoalsService.findOne(user.userId, id, user);
  }

  @Post()
  async create(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateSavingsGoalDto,
  ) {
    return this.savingsGoalsService.create(user.userId, dto, user);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateSavingsGoalDto,
  ) {
    return this.savingsGoalsService.update(user.userId, id, dto, user);
  }

  @Post(':id/top-up')
  @HttpCode(HttpStatus.OK)
  async topUp(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: TopUpSavingsGoalDto,
  ) {
    return this.savingsGoalsService.topUp(user.userId, id, dto, user);
  }

  @Post(':id/withdraw')
  @HttpCode(HttpStatus.OK)
  async withdraw(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: WithdrawSavingsGoalDto,
  ) {
    return this.savingsGoalsService.withdraw(user.userId, id, dto, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser('userId') userId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    await this.savingsGoalsService.remove(userId, id);
  }
}
