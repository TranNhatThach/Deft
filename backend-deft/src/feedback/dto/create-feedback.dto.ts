import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

export const FEEDBACK_CATEGORIES = ['bug', 'ux', 'feature', 'other'] as const;
export const FEEDBACK_PLATFORMS = ['web', 'mobile', 'mobile-web'] as const;

export class CreateFeedbackDto {
  @IsEnum(FEEDBACK_CATEGORIES, {
    message: 'category phải là bug, ux, feature hoặc other',
  })
  category: (typeof FEEDBACK_CATEGORIES)[number];

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'Nội dung góp ý phải là chuỗi ký tự' })
  @MinLength(5, { message: 'Vui lòng mô tả ít nhất 5 ký tự' })
  @MaxLength(2000, { message: 'Nội dung góp ý tối đa 2000 ký tự' })
  message: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  page_path?: string | null;

  @IsOptional()
  @IsEnum(FEEDBACK_PLATFORMS, {
    message: 'app_platform phải là web, mobile hoặc mobile-web',
  })
  app_platform?: (typeof FEEDBACK_PLATFORMS)[number];
}
