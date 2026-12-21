import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
  Equals,
  IsOptional,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { STRONG_PASSWORD_REGEX } from '../../common/constants';

export class RegisterDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @MaxLength(255, { message: 'Email không quá 255 ký tự' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'Mật khẩu phải chứa ít nhất 8 ký tự' })
  @MaxLength(128, { message: 'Mật khẩu không quá 128 ký tự' })
  @Matches(STRONG_PASSWORD_REGEX, {
    message: 'Mật khẩu phải có ít nhất 1 chữ hoa, 1 chữ số và 1 ký tự đặc biệt',
  })
  password: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'Tên hiển thị ít nhất 2 ký tự' })
  @MaxLength(100, { message: 'Tên hiển thị không quá 100 ký tự' })
  display_name: string;

  @Equals(true, { message: 'Bạn phải đồng ý với Điều khoản dịch vụ và Chính sách bảo mật' })
  accepted_terms: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstile_token?: string;
}
