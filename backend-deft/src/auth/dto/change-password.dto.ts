import { IsString, IsNotEmpty, MinLength, MaxLength, Matches } from 'class-validator';
import { STRONG_PASSWORD_REGEX } from '../../common/constants';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Mật khẩu hiện tại không được để trống' })
  @MaxLength(128, { message: 'Mật khẩu không quá 128 ký tự' })
  current_password: string;

  @IsString()
  @MinLength(8, { message: 'Mật khẩu mới phải chứa ít nhất 8 ký tự' })
  @MaxLength(128, { message: 'Mật khẩu mới không quá 128 ký tự' })
  @Matches(STRONG_PASSWORD_REGEX, {
    message: 'Mật khẩu mới phải có ít nhất 1 chữ hoa, 1 chữ số và 1 ký tự đặc biệt',
  })
  new_password: string;
}
