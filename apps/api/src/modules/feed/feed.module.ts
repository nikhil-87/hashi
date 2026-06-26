import { Module } from '@nestjs/common';
import { FeedService } from './feed.service';
import { FeedController } from './feed.controller';
import { ReferralsModule } from '../referrals/referrals.module';
import { ProfileModule } from '../profile/profile.module';

@Module({
  imports: [ReferralsModule, ProfileModule],
  controllers: [FeedController],
  providers: [FeedService],
  exports: [FeedService],
})
export class FeedModule {}
