import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ReferralsService } from './referrals.service';
import { CreateReferralTargetDto } from './dto/create-target.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('referrals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('referrals')
export class ReferralsController {
  constructor(private readonly referrals: ReferralsService) {}

  @Post('targets')
  createTarget(
    @CurrentUser() userId: string,
    @Body() dto: CreateReferralTargetDto,
  ) {
    return this.referrals.createTarget(userId, dto);
  }

  @Get('targets/:id/paths')
  paths(@CurrentUser() userId: string, @Param('id') id: string) {
    return this.referrals.paths(userId, id);
  }

  @Get('targets/:id/score')
  score(@CurrentUser() userId: string, @Param('id') id: string) {
    return this.referrals.score(userId, id);
  }

  @Get('discovery')
  discovery(@CurrentUser() userId: string) {
    return this.referrals.discovery(userId);
  }
}
