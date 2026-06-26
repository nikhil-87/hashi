import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AppConfig } from '../../common/config/app.config';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import { AuthService } from '../auth/auth.service';

interface LinkedInUserInfo {
  sub: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email?: string;
  email_verified?: boolean;
  locale?: string | { country: string; language: string };
}

/**
 * Real "Sign in with LinkedIn" using OpenID Connect — the only official,
 * free, self-serve LinkedIn integration. It authenticates the member and
 * returns their basic profile (name, photo, email, headline-equivalent).
 *
 * Important: LinkedIn's OIDC scopes do NOT include connections. This enriches
 * identity only; the user's network still comes from the CSV export or another
 * ConnectionProvider. Gated behind LINKEDIN_CLIENT_ID so the app runs without
 * it (the simulated provider remains the default for demos).
 */
@Injectable()
export class LinkedInOAuthService {
  private readonly logger = new Logger(LinkedInOAuthService.name);
  private static readonly AUTH_URL =
    'https://www.linkedin.com/oauth/v2/authorization';
  private static readonly TOKEN_URL =
    'https://www.linkedin.com/oauth/v2/accessToken';
  private static readonly USERINFO_URL =
    'https://api.linkedin.com/v2/userinfo';

  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    private readonly config: AppConfig,
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  get enabled(): boolean {
    return this.config.linkedInOAuthEnabled;
  }

  /** Build the LinkedIn consent URL for sign-in. State is a signed nonce. */
  async signInUrl(): Promise<string> {
    this.assertEnabled();
    const state = await this.jwt.signAsync(
      { kind: 'signin', nonce: Math.random().toString(36).slice(2) },
      { secret: this.config.jwtAccessSecret, expiresIn: 600 },
    );
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.linkedInClientId,
      redirect_uri: this.config.linkedInRedirectUri,
      scope: 'openid profile email',
      state,
    });
    return `${LinkedInOAuthService.AUTH_URL}?${params.toString()}`;
  }

  /**
   * Handle the OAuth callback: verify state, exchange the code for a token,
   * fetch the member's verified profile, find-or-create the Hashi user, issue a
   * session, and return a web URL carrying the tokens in the URL fragment.
   */
  async handleCallback(code: string, state: string): Promise<string> {
    this.assertEnabled();
    try {
      await this.jwt.verifyAsync(state, {
        secret: this.config.jwtAccessSecret,
      });
    } catch {
      throw new BadRequestException('Invalid or expired OAuth state');
    }

    const token = await this.exchangeCode(code);
    const info = await this.fetchUserInfo(token);

    const fullName =
      info.name ??
      ([info.given_name, info.family_name].filter(Boolean).join(' ').trim() ||
        'LinkedIn User');
    const email =
      info.email ?? `linkedin-${info.sub}@users.noreply.hashi.app`;

    const user = await this.auth.findOrCreateIdentityUser(
      email,
      fullName,
      info.picture ?? null,
    );

    // OIDC returns verified name, email, and picture (no headline/connections).
    await this.store.profiles.upsert(user.id, {
      location:
        typeof info.locale === 'object' ? info.locale.country : info.locale,
    });

    const session = await this.auth.issueSession(user);
    this.logger.log(`LinkedIn sign-in for ${email}`);

    // Hand tokens to the SPA via the URL fragment (not logged by servers).
    const frag = new URLSearchParams({
      access: session.accessToken,
      refresh: session.refreshToken,
    });
    return `${this.config.webUrl}/auth/callback#${frag.toString()}`;
  }

  private async exchangeCode(code: string): Promise<string> {
    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.config.linkedInClientId,
      client_secret: this.config.linkedInClientSecret,
      redirect_uri: this.config.linkedInRedirectUri,
    });
    const res = await fetch(LinkedInOAuthService.TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!res.ok) {
      throw new BadRequestException(
        `LinkedIn token exchange failed: ${res.status}`,
      );
    }
    const data = (await res.json()) as { access_token?: string };
    if (!data.access_token) {
      throw new BadRequestException('LinkedIn returned no access token');
    }
    return data.access_token;
  }

  private async fetchUserInfo(token: string): Promise<LinkedInUserInfo> {
    const res = await fetch(LinkedInOAuthService.USERINFO_URL, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new BadRequestException(
        `LinkedIn userinfo request failed: ${res.status}`,
      );
    }
    return (await res.json()) as LinkedInUserInfo;
  }

  private assertEnabled(): void {
    if (!this.enabled) {
      throw new BadRequestException(
        'LinkedIn OAuth is not configured. Set LINKEDIN_CLIENT_ID and ' +
          'LINKEDIN_CLIENT_SECRET to enable real sign-in.',
      );
    }
  }
}
