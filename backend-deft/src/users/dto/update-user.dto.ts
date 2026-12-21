import {
  IsOptional,
  IsString,
  MinLength,
  MaxLength,
  IsIn,
  IsBoolean,
  IsNumber,
  Min,
  Max,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { SUPPORTED_CURRENCIES } from '../../common/constants';

export class UserUiPreferencesDto {
  @IsOptional()
  @IsIn(['light', 'dark'])
  theme?: 'light' | 'dark';

  @IsOptional()
  @IsString()
  @MaxLength(64)
  packSelection?: string;

  @IsOptional()
  @IsIn(['off', 'subtle', 'vivid'])
  backdropIntensity?: 'off' | 'subtle' | 'vivid';

  @IsOptional()
  @IsBoolean()
  ambientFxEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  decorationsEnabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  musicTrackId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  musicVolume?: number;

  @IsOptional()
  @IsBoolean()
  crackleEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  reminderEnabled?: boolean;

  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'reminderTime phải đúng định dạng HH:MM' })
  reminderTime?: string;
}

export class UpdateUserDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'Tên hiển thị ít nhất 2 ký tự' })
  @MaxLength(100, { message: 'Tên hiển thị không quá 100 ký tự' })
  display_name?: string;

  @IsOptional()
  @IsIn(SUPPORTED_CURRENCIES, {
    message: `Đơn vị tiền tệ phải thuộc danh sách: ${SUPPORTED_CURRENCIES.join(', ')}`,
  })
  currency?: string;

  @IsOptional()
  @IsBoolean({ message: 'notifications_enabled phải là boolean' })
  notifications_enabled?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => UserUiPreferencesDto)
  ui_preferences?: UserUiPreferencesDto | null;
}
