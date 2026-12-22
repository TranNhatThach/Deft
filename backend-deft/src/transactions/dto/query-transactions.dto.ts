import {
  IsOptional,
  IsUUID,
  IsISO8601,
  IsInt,
  Min,
  Max,
  IsEnum,
  IsString,
  MaxLength,
  IsNumber,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { MAX_FINANCIAL_AMOUNT } from '../../common/constants';

export class QueryTransactionsDto {
  @IsOptional()
  @IsUUID('4')
  category_id?: string;

  @IsOptional()
  @IsUUID('4')
  budget_period_id?: string;

  @IsOptional()
  @IsEnum(['expense', 'income'], { message: 'type phải là expense hoặc income' })
  type?: 'expense' | 'income';

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(MAX_FINANCIAL_AMOUNT)
  min_amount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(MAX_FINANCIAL_AMOUNT)
  max_amount?: number;

  @IsOptional()
  @IsEnum(['date_desc', 'date_asc', 'amount_desc', 'amount_asc'], {
    message: 'sort phải là date_desc, date_asc, amount_desc hoặc amount_asc',
  })
  sort?: 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc' = 'date_desc';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
