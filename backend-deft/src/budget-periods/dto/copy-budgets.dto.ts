import { IsUUID } from 'class-validator';

export class CopyBudgetsDto {
  @IsUUID('4', { message: 'source_period_id phải là UUID v4 hợp lệ' })
  source_period_id: string;
}
