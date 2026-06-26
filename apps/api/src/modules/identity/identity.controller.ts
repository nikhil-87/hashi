import {
  Controller,
  Get,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IdentityService } from './identity.service';
import { LinkedInOAuthService } from './linkedin-oauth.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@ApiTags('identity')
@Controller('identity')
export class IdentityController {
  constructor(
    private readonly identity: IdentityService,
    private readonly linkedInOAuth: LinkedInOAuthService,
  ) {}

  /** Whether real LinkedIn OAuth is configured on this deployment. */
  @Get('linkedin/status')
  status() {
    return { oauthEnabled: this.linkedInOAuth.enabled };
  }

  /**
   * Single sign-in entry point. When real OAuth is configured, returns the
   * LinkedIn consent URL to redirect to. Otherwise signs in immediately with a
   * simulated LinkedIn identity and returns a full session.
   */
  @Post('linkedin/signin')
  async signin() {
    if (this.linkedInOAuth.enabled) {
      return { mode: 'oauth', url: await this.linkedInOAuth.signInUrl() };
    }
    const session = await this.identity.signInWithSimulatedLinkedIn();
    return { mode: 'session', ...session };
  }

  /** OAuth callback (public): LinkedIn redirects here with code + state. */
  @Get('linkedin/callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    const redirectTo = await this.linkedInOAuth.handleCallback(code, state);
    res.redirect(redirectTo);
  }

  /** Re-sync the signed-in user's profile + network from LinkedIn. */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('linkedin/resync')
  resync(@CurrentUser() userId: string) {
    return this.identity.connect(userId);
  }
}
