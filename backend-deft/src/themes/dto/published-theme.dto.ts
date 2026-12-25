import { IsIn, IsObject, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export const PUBLISHED_THEME_STATUSES = ['draft', 'published'] as const;
export const SAFE_THEME_ID_RE = /^[a-z0-9][a-z0-9-_]{1,62}$/;

export class UpsertPublishedThemeDto {
  @IsString()
  @Matches(SAFE_THEME_ID_RE, {
    message: 'ID theme chỉ gồm chữ thường, số, gạch ngang hoặc gạch dưới (2-63 ký tự)',
  })
  id!: string;

  @IsString()
  @MinLength(2, { message: 'Tên theme cần ít nhất 2 ký tự' })
  @MaxLength(100, { message: 'Tên theme tối đa 100 ký tự' })
  name!: string;

  @IsOptional()
  @IsIn(PUBLISHED_THEME_STATUSES, { message: 'Trạng thái theme không hợp lệ' })
  status?: (typeof PUBLISHED_THEME_STATUSES)[number];

  @IsObject({ message: 'Manifest theme phải là JSON object hợp lệ' })
  manifest!: Record<string, unknown>;
}

export class UpdatePublishedThemeStatusDto {
  @IsIn(PUBLISHED_THEME_STATUSES, { message: 'Trạng thái theme không hợp lệ' })
  status!: (typeof PUBLISHED_THEME_STATUSES)[number];
}
