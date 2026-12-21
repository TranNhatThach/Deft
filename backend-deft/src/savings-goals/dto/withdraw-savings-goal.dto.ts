import { IsBoolean, IsNumber, IsOptional, IsUUID, Min, Max } from 'class-validator';
import { MAX_FINANCIAL_AMOUNT, MIN_FINANCIAL_AMOUNT } from '../../common/constants';

export class WithdrawSavingsGoalDto {
  @IsNumber({}, { message: 'amount phải là số hợp lệ' })
  @Min(MIN_FINANCIAL_AMOUNT, { message: 'Số tiền rút phải lớn hơn 0' })
  @Max(MAX_FINANCIAL_AMOUNT, { message: 'Số tiền rút vượt quá giới hạn cho phép' })
  amount: number;

  @IsOptional()
  @IsBoolean({ message: 'record_transaction phải là boolean' })
  record_transaction?: boolean;

  @IsOptional()
  @IsUUID('4', { message: 'category_id phải là UUID v4 hợp lệ' })
  category_id?: string;
}
