import { Body, Controller, Get, Patch, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { StructuredResume } from '@hashi/shared-types';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profile: ProfileService) {}

  @Get()
  get(@CurrentUser() userId: string) {
    return this.profile.get(userId);
  }

  @Patch()
  update(@CurrentUser() userId: string, @Body() dto: UpdateProfileDto) {
    return this.profile.update(userId, dto);
  }

  @Get('metrics')
  metrics(@CurrentUser() userId: string) {
    return this.profile.metrics(userId);
  }

  /** The full structured profile shown in editable sections. */
  @Get('structured')
  getStructured(@CurrentUser() userId: string) {
    return this.profile.getStructured(userId);
  }

  /** Save the edited structured profile. */
  @Put('structured')
  updateStructured(
    @CurrentUser() userId: string,
    @Body() body: StructuredResume,
  ) {
    return this.profile.updateStructured(userId, body);
  }
}
