import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty({ message: 'Refresh token không được để trống' })
  @MaxLength(512, { message: 'Refresh token vượt quá độ dài cho phép' })
  refresh_token: string;
}
