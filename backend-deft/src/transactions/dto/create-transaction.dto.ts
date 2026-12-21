import {
  IsUUID,
  IsNumber,
  IsEnum,
  IsOptional,
  IsString,
  IsISO8601,
  Min,
  Max,
  MaxLength,
  Matches,
} from 'class-validator';
import {
  MAX_FINANCIAL_AMOUNT,
  MAX_RECEIPT_DATA_URL_LENGTH,
  MIN_FINANCIAL_AMOUNT,
  RECEIPT_DATA_URL_REGEX,
} from '../../common/constants';

export class CreateTransactionDto {
  @IsUUID('4', { message: 'category_id phải là UUID v4 hợp lệ' })
  category_id: string;

  @IsNumber({}, { message: 'amount phải là số hợp lệ' })
  @Min(MIN_FINANCIAL_AMOUNT, { message: 'Số tiền giao dịch phải lớn hơn 0' })
  @Max(MAX_FINANCIAL_AMOUNT, { message: 'Số tiền vượt quá giới hạn' })
  amount: number;

  @IsEnum(['expense', 'income'], { message: 'type phải là expense hoặc income' })
  type: 'expense' | 'income';

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Ghi chú không quá 500 ký tự' })
  note?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_RECEIPT_DATA_URL_LENGTH, { message: 'Ảnh hóa đơn vượt quá dung lượng cho phép' })
  @Matches(RECEIPT_DATA_URL_REGEX, { message: 'Ảnh hóa đơn phải là JPEG, PNG hoặc WebP hợp lệ' })
  receipt_image?: string | null;

  @IsISO8601({}, { message: 'transaction_date phải đúng định dạng YYYY-MM-DD hoặc ISO8601' })
  transaction_date: string;
}
