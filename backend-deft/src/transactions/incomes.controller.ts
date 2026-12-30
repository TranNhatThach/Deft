import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { CreateIncomeDto } from './dto/create-income.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';
import { CurrentUser, UserPayload } from '../common/decorators/current-user.decorator';

@Controller('incomes')
export class IncomesController {
  constructor(private transactionsService: TransactionsService) {}

  @Get()
  async findAll(
    @CurrentUser() user: UserPayload,
    @Query() query: QueryTransactionsDto,
  ) {
    return this.transactionsService.findAll(
      user.userId,
      {
        ...query,
        type: 'income',
      },
      user,
    );
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.transactionsService.findOne(user.userId, id, 'income', user);
  }

  @Post()
  async create(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateIncomeDto,
  ) {
    return this.transactionsService.create(
      user.userId,
      {
        ...dto,
        type: 'income',
      },
      user,
    );
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateIncomeDto,
  ) {
    return this.transactionsService.update(
      user.userId,
      id,
      { ...dto, type: 'income' },
      'income',
      user,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    await this.transactionsService.remove(user.userId, id, 'income', user);
  }
}
