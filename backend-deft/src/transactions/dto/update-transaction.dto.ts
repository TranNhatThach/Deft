import {
  IsOptional,
  IsUUID,
  IsNumber,
  IsEnum,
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

export class UpdateTransactionDto {
  @IsOptional()
  @IsUUID('4')
  category_id?: string;

  @IsOptional()
  @IsNumber()
  @Min(MIN_FINANCIAL_AMOUNT)
  @Max(MAX_FINANCIAL_AMOUNT)
  amount?: number;

  @IsOptional()
  @IsEnum(['expense', 'income'])
  type?: 'expense' | 'income';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(MAX_RECEIPT_DATA_URL_LENGTH, { message: 'Ảnh hóa đơn vượt quá dung lượng cho phép' })
  @Matches(RECEIPT_DATA_URL_REGEX, { message: 'Ảnh hóa đơn phải là JPEG, PNG hoặc WebP hợp lệ' })
  receipt_image?: string | null;

  @IsOptional()
  @IsISO8601()
  transaction_date?: string;
}
