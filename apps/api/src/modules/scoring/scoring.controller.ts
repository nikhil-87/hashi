import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ScoringService } from './scoring.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('scoring')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('scoring')
export class ScoringController {
  constructor(private readonly scoring: ScoringService) {}

  @Get('readiness')
  readiness(
    @CurrentUser() userId: string,
    @Query('role') role?: string,
  ) {
    return this.scoring.readiness(userId, role);
  }

  @Get('success')
  success(
    @CurrentUser() userId: string,
    @Query('personId') personId: string,
    @Query('targetId') targetId: string,
  ) {
    return this.scoring.success(userId, personId, targetId);
  }
}
