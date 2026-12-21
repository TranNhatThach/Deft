import { IsEmail, IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Email không đúng định dạng' })
  @MaxLength(255)
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
  @MaxLength(128, { message: 'Mật khẩu không quá 128 ký tự' })
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  turnstile_token?: string;
}
