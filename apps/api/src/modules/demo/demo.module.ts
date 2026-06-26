import { Module } from '@nestjs/common';
import { DemoService } from './demo.service';
import { DemoController } from './demo.controller';
import { IdentityModule } from '../identity/identity.module';
import { ReferralsModule } from '../referrals/referrals.module';

@Module({
  imports: [IdentityModule, ReferralsModule],
  controllers: [DemoController],
  providers: [DemoService],
})
export class DemoModule {}
