import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ConnectionsService } from './connections.service';
import { ImportConnectionsDto } from './dto/import-connections.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('connections')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('connections')
export class ConnectionsController {
  constructor(private readonly connections: ConnectionsService) {}

  @Post('import')
  import(@CurrentUser() userId: string, @Body() dto: ImportConnectionsDto) {
    return this.connections.import(userId, dto);
  }

  @Get()
  list(@CurrentUser() userId: string) {
    return this.connections.list(userId);
  }
}
