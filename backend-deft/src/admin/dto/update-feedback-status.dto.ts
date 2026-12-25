import { IsIn } from 'class-validator';
import { ADMIN_FEEDBACK_STATUSES } from './query-admin-feedback.dto';

export class UpdateFeedbackStatusDto {
  @IsIn(ADMIN_FEEDBACK_STATUSES, {
    message: 'Trạng thái góp ý không hợp lệ',
  })
  status!: (typeof ADMIN_FEEDBACK_STATUSES)[number];
}
