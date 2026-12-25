import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FeedbackService } from './feedback.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 900000 } })
  async create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateFeedbackDto,
  ) {
    return this.feedbackService.create(userId, dto);
  }

  @Get('mine')
  async findMine(
    @CurrentUser('userId') userId: string,
    @Query() query: QueryFeedbackDto,
  ) {
    return this.feedbackService.findMine(userId, query);
  }
}
