import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export const ADMIN_BROADCAST_AUDIENCES = ['all', 'active_7d', 'notifications_on'] as const;

export class BroadcastAnnouncementDto {
  @IsString()
  @MinLength(3, { message: 'Tiêu đề cần ít nhất 3 ký tự' })
  @MaxLength(120, { message: 'Tiêu đề tối đa 120 ký tự' })
  title!: string;

  @IsString()
  @MinLength(5, { message: 'Nội dung cần ít nhất 5 ký tự' })
  @MaxLength(1000, { message: 'Nội dung tối đa 1000 ký tự' })
  message!: string;

  @IsIn(ADMIN_BROADCAST_AUDIENCES, {
    message: 'Đối tượng nhận thông báo không hợp lệ',
  })
  audience!: (typeof ADMIN_BROADCAST_AUDIENCES)[number];
}
