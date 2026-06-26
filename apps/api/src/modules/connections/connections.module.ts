import { Module } from '@nestjs/common';
import { ConnectionsService } from './connections.service';
import { ConnectionsController } from './connections.controller';
import { ConnectionProviderRegistry } from './connection-provider.registry';

@Module({
  controllers: [ConnectionsController],
  providers: [ConnectionsService, ConnectionProviderRegistry],
  exports: [ConnectionsService],
})
export class ConnectionsModule {}
