import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { OutreachStatus } from '@hashi/shared-types';
import { JobAnalysisService } from './job-analysis.service';
import { CreateJobAnalysisDto } from './dto/create-job-analysis.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('job-analyses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('job-analyses')
export class JobAnalysisController {
  constructor(private readonly analyses: JobAnalysisService) {}

  /** Network-backed company search for the analysis wizard. */
  @Get('companies')
  searchCompanies(
    @CurrentUser() userId: string,
    @Query('search') search = '',
  ) {
    return this.analyses.searchCompanies(userId, search);
  }

  @Get()
  list(@CurrentUser() userId: string) {
    return this.analyses.list(userId);
  }

  @Get(':id')
  get(@CurrentUser() userId: string, @Param('id') id: string) {
    return this.analyses.get(userId, id);
  }

  @Post()
  analyze(@CurrentUser() userId: string, @Body() dto: CreateJobAnalysisDto) {
    return this.analyses.analyze(userId, dto);
  }

  /** Reveal the next batch of ranked referrers. */
  @Post(':id/more')
  more(@CurrentUser() userId: string, @Param('id') id: string) {
    return this.analyses.reveal(userId, id);
  }

  /** Edit and save a referrer's outreach message. */
  @Patch(':id/message')
  updateMessage(
    @CurrentUser() userId: string,
    @Param('id') id: string,
    @Body() body: { personId: string; message: string },
  ) {
    return this.analyses.updateMessage(userId, id, body.personId, body.message);
  }

  /** Mark a referrer as sent / got referral / no response. */
  @Patch(':id/outreach-status')
  updateStatus(
    @CurrentUser() userId: string,
    @Param('id') id: string,
    @Body() body: { personId: string; status: OutreachStatus },
  ) {
    return this.analyses.updateOutreachStatus(
      userId,
      id,
      body.personId,
      body.status,
    );
  }

  /** Community outreach stats (informational; not used in ranking). */
  @Get(':id/community-stats')
  async communityStats(
    @CurrentUser() userId: string,
    @Param('id') id: string,
  ) {
    const analysis = await this.analyses.get(userId, id);
    return this.analyses.communityStats(analysis.companyName, analysis.role);
  }
}
