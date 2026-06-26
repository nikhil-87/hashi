import { Module } from '@nestjs/common';
import { AppConfigModule } from './common/config/config.module';
import { PersistenceModule } from './infra/persistence/persistence.module';
import { AiModule } from './modules/ai/ai.module';
import { AuthModule } from './modules/auth/auth.module';
import { ProfileModule } from './modules/profile/profile.module';
import { ConnectionsModule } from './modules/connections/connections.module';
import { ResumeModule } from './modules/resume/resume.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { GraphModule } from './modules/graph/graph.module';
import { ReferralsModule } from './modules/referrals/referrals.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { ScoringModule } from './modules/scoring/scoring.module';
import { OutreachModule } from './modules/outreach/outreach.module';
import { CoachModule } from './modules/coach/coach.module';
import { FeedModule } from './modules/feed/feed.module';
import { HealthModule } from './modules/health/health.module';
import { DemoModule } from './modules/demo/demo.module';
import { IdentityModule } from './modules/identity/identity.module';
import { JobAnalysisModule } from './modules/job-analysis/job-analysis.module';

@Module({
  imports: [
    // Infrastructure (global)
    AppConfigModule,
    PersistenceModule,
    AiModule,
    AuthModule,
    // Features
    ProfileModule,
    ConnectionsModule,
    ResumeModule,
    CompaniesModule,
    GraphModule,
    ReferralsModule,
    JobsModule,
    ScoringModule,
    OutreachModule,
    CoachModule,
    FeedModule,
    HealthModule,
    DemoModule,
    IdentityModule,
    JobAnalysisModule,
  ],
})
export class AppModule {}
