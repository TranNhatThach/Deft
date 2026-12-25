import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const ADMIN_USER_ACTIVITY_FILTERS = ['all', 'active_7d', 'inactive'] as const;
export const ADMIN_USER_SORT_OPTIONS = ['newest', 'most_transactions'] as const;

export class QueryAdminUsersDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  search?: string;

  @IsOptional()
  @IsIn(ADMIN_USER_ACTIVITY_FILTERS)
  activity?: (typeof ADMIN_USER_ACTIVITY_FILTERS)[number];

  @IsOptional()
  @IsIn(ADMIN_USER_SORT_OPTIONS)
  sort?: (typeof ADMIN_USER_SORT_OPTIONS)[number];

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
