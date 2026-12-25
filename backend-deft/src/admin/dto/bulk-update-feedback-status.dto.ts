import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsUUID } from 'class-validator';
import { ADMIN_FEEDBACK_STATUSES } from './query-admin-feedback.dto';

export class BulkUpdateFeedbackStatusDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Vui lòng chọn ít nhất 1 góp ý' })
  @ArrayMaxSize(50, { message: 'Chỉ được cập nhật tối đa 50 góp ý mỗi lần' })
  @IsUUID('4', { each: true, message: 'ID góp ý không hợp lệ' })
  ids!: string[];

  @IsIn(ADMIN_FEEDBACK_STATUSES, {
    message: 'Trạng thái góp ý không hợp lệ',
  })
  status!: (typeof ADMIN_FEEDBACK_STATUSES)[number];
}
