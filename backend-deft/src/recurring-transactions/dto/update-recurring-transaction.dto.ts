import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT } from '../../common/constants';

export class UpdateRecurringTransactionDto {
  @IsOptional()
  @IsUUID('4', { message: 'category_id phải là UUID v4 hợp lệ' })
  category_id?: string;

  @IsOptional()
  @IsNumber({}, { message: 'amount phải là số hợp lệ' })
  @Min(MIN_FINANCIAL_AMOUNT, { message: 'Số tiền phải lớn hơn 0' })
  @Max(MAX_FINANCIAL_AMOUNT, { message: 'Số tiền vượt quá giới hạn cho phép' })
  amount?: number;

  @IsOptional()
  @IsEnum(['expense', 'income'], { message: 'type phải là expense hoặc income' })
  type?: 'expense' | 'income';

  @IsOptional()
  @IsString({ message: 'note phải là chuỗi văn bản' })
  @MaxLength(200, { message: 'Ghi chú tối đa 200 ký tự' })
  note?: string | null;

  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly'], {
    message: 'frequency phải là daily, weekly hoặc monthly',
  })
  frequency?: 'daily' | 'weekly' | 'monthly';

  @IsOptional()
  @IsDateString({}, { message: 'next_due_date phải là ngày hợp lệ (YYYY-MM-DD)' })
  next_due_date?: string;

  @IsOptional()
  @IsBoolean({ message: 'is_active phải là boolean' })
  is_active?: boolean;
}
