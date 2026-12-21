import {
  IsUUID,
  IsNumber,
  Min,
  Max,
  IsOptional,
  IsString,
  MaxLength,
  IsISO8601,
} from 'class-validator';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT } from '../../common/constants';

export class UpdateIncomeDto {
  @IsOptional()
  @IsUUID('4', { message: 'category_id phải là UUID v4' })
  category_id?: string;

  @IsOptional()
  @IsNumber({}, { message: 'amount phải là số' })
  @Min(MIN_FINANCIAL_AMOUNT, { message: 'Số tiền thu nhập phải lớn hơn 0' })
  @Max(MAX_FINANCIAL_AMOUNT, { message: 'Số tiền thu nhập vượt quá giới hạn cho phép' })
  amount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'note tối đa 500 ký tự' })
  note?: string | null;

  @IsOptional()
  @IsISO8601({}, { message: 'transaction_date phải đúng định dạng ngày tháng' })
  transaction_date?: string;
}
