import { IsString, MinLength, MaxLength, Matches } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @MinLength(32, { message: 'Token đặt lại mật khẩu không hợp lệ' })
  @MaxLength(256)
  token: string;

  @IsString()
  @MinLength(8, { message: 'Mật khẩu mới phải ít nhất 8 ký tự' })
  @MaxLength(128, { message: 'Mật khẩu mới không quá 128 ký tự' })
  @Matches(/^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/, {
    message: 'Mật khẩu mới phải có chữ hoa, chữ số và ký tự đặc biệt',
  })
  new_password: string;
}
