import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { OutreachService } from './outreach.service';
import { GeneratePackageDto } from './dto/generate-package.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('outreach')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('outreach')
export class OutreachController {
  constructor(private readonly outreach: OutreachService) {}

  @Post('package')
  generate(@CurrentUser() userId: string, @Body() dto: GeneratePackageDto) {
    return this.outreach.generate(userId, dto);
  }

  @Get('package/:id')
  get(@CurrentUser() userId: string, @Param('id') id: string) {
    return this.outreach.get(userId, id);
  }
}
