import { IsOptional, IsNumber, Min, Max, IsISO8601 } from 'class-validator';
import { MAX_FINANCIAL_AMOUNT } from '../../common/constants';

export class UpdateBudgetPeriodDto {
  @IsOptional()
  @IsNumber({}, { message: 'total_limit phải là số' })
  @Min(0, { message: 'total_limit không được âm' })
  @Max(MAX_FINANCIAL_AMOUNT, { message: 'total_limit vượt quá giới hạn cho phép' })
  total_limit?: number;

  @IsOptional()
  @IsISO8601({}, { message: 'start_date phải có định dạng YYYY-MM-DD' })
  start_date?: string;

  @IsOptional()
  @IsISO8601({}, { message: 'end_date phải có định dạng YYYY-MM-DD' })
  end_date?: string;
}
