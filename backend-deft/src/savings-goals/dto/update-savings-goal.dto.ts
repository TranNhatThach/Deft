import {
  IsOptional,
  IsString,
  MinLength,
  MaxLength,
  IsNumber,
  Min,
  Max,
  IsISO8601,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT } from '../../common/constants';

export class UpdateSavingsGoalDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1, { message: 'Tên mục tiêu không được để trống' })
  @MaxLength(100, { message: 'Tên mục tiêu không quá 100 ký tự' })
  name?: string;

  @IsOptional()
  @IsNumber({}, { message: 'target_amount phải là số hợp lệ' })
  @Min(MIN_FINANCIAL_AMOUNT, { message: 'Số tiền mục tiêu phải lớn hơn 0' })
  @Max(MAX_FINANCIAL_AMOUNT, { message: 'Số tiền mục tiêu vượt quá giới hạn cho phép' })
  target_amount?: number;

  @IsOptional()
  @IsISO8601({}, { message: 'deadline phải đúng định dạng YYYY-MM-DD hoặc ISO8601' })
  deadline?: string | null;
}
