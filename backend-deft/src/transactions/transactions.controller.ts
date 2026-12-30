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
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { UpdateTransactionDto } from './dto/update-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';
import { CurrentUser, UserPayload } from '../common/decorators/current-user.decorator';

@Controller('transactions')
export class TransactionsController {
  constructor(private transactionsService: TransactionsService) {}

  @Get()
  async findAll(
    @CurrentUser() user: UserPayload,
    @Query() query: QueryTransactionsDto,
  ) {
    return this.transactionsService.findAll(user.userId, query, user);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.transactionsService.findOne(user.userId, id, undefined, user);
  }

  @Post()
  async create(
    @CurrentUser() user: UserPayload,
    @Body() dto: CreateTransactionDto,
  ) {
    return this.transactionsService.create(user.userId, dto, user);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateTransactionDto,
  ) {
    return this.transactionsService.update(user.userId, id, dto, undefined, user);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    await this.transactionsService.remove(user.userId, id, undefined, user);
  }
}
