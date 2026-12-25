import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const ADMIN_FEEDBACK_STATUSES = ['open', 'triaged', 'resolved', 'dismissed'] as const;
export const ADMIN_FEEDBACK_CATEGORIES = ['bug', 'ux', 'feature', 'other'] as const;

export class QueryAdminFeedbackDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(ADMIN_FEEDBACK_STATUSES)
  status?: (typeof ADMIN_FEEDBACK_STATUSES)[number];

  @IsOptional()
  @IsIn(ADMIN_FEEDBACK_CATEGORIES)
  category?: (typeof ADMIN_FEEDBACK_CATEGORIES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number = 20;
}
