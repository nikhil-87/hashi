import { Module } from '@nestjs/common';
import { IdentityService } from './identity.service';
import { LinkedInOAuthService } from './linkedin-oauth.service';
import { IdentityController } from './identity.controller';
import { ConnectionsModule } from '../connections/connections.module';
import { AppConfig } from '../../common/config/app.config';
import { IDENTITY_PROVIDER } from '../../core/ports/identity-provider.port';
import type { IdentityProvider } from '../../core/ports/identity-provider.port';
import { MockLinkedInProvider } from './providers/mock-linkedin.provider';

/**
 * Binds the IdentityProvider. Defaults to the LinkedIn simulation so the full
 * connect-and-fetch flow works without a (nonexistent) LinkedIn connections
 * API. Real "Sign in with LinkedIn" (OpenID Connect) is provided by
 * LinkedInOAuthService and activates when LINKEDIN_CLIENT_ID is set.
 */
@Module({
  imports: [ConnectionsModule],
  controllers: [IdentityController],
  providers: [
    IdentityService,
    LinkedInOAuthService,
    {
      provide: IDENTITY_PROVIDER,
      inject: [AppConfig],
      useFactory: (_config: AppConfig): IdentityProvider => {
        // IDENTITY_PROVIDER env could select a real adapter later.
        return new MockLinkedInProvider();
      },
    },
  ],
  exports: [IdentityService],
})
export class IdentityModule {}
