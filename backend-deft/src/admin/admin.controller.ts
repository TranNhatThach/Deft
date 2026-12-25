import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, UserPayload } from '../common/decorators/current-user.decorator';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { BroadcastAnnouncementDto } from './dto/broadcast-announcement.dto';
import { BulkUpdateFeedbackStatusDto } from './dto/bulk-update-feedback-status.dto';
import { QueryAdminFeedbackDto } from './dto/query-admin-feedback.dto';
import { QueryAdminUsersDto } from './dto/query-admin-users.dto';
import { UpdateFeedbackStatusDto } from './dto/update-feedback-status.dto';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('users')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  listUsers(@Query() query: QueryAdminUsersDto) {
    return this.adminService.listUsers(query);
  }

  @Get('feedback')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  listFeedback(@Query() query: QueryAdminFeedbackDto) {
    return this.adminService.listFeedback(query);
  }

  // Must be declared before feedback/:id/status so NestJS matches the literal path first.
  @Patch('feedback/bulk-status')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  bulkUpdateFeedbackStatus(
    @CurrentUser() admin: UserPayload,
    @Body() dto: BulkUpdateFeedbackStatusDto,
  ) {
    return this.adminService.bulkUpdateFeedbackStatus(admin.userId, dto);
  }

  @Patch('feedback/:id/status')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  updateFeedbackStatus(
    @CurrentUser() admin: UserPayload,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateFeedbackStatusDto,
  ) {
    return this.adminService.updateFeedbackStatus(admin.userId, id, dto);
  }

  @Post('announcements/broadcast')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  broadcastAnnouncement(
    @CurrentUser() admin: UserPayload,
    @Body() dto: BroadcastAnnouncementDto,
  ) {
    return this.adminService.broadcastAnnouncement(admin.userId, dto);
  }
}
