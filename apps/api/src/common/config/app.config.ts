import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** Typed access to environment configuration. */
@Injectable()
export class AppConfig {
  constructor(private readonly config: ConfigService) {}

  get<T = string>(key: string, fallback?: T): T {
    return this.config.get<T>(key) ?? (fallback as T);
  }

  get persistence(): 'memory' | 'prisma' {
    return this.get<string>('PERSISTENCE', 'memory') === 'prisma'
      ? 'prisma'
      : 'memory';
  }

  get aiProvider(): string {
    return this.get('AI_PROVIDER', 'null');
  }

  get resumeParser(): string {
    return this.get('RESUME_PARSER', 'local');
  }

  get storageProvider(): string {
    return this.get('CLOUDINARY_CLOUD_NAME') ? 'cloudinary' : 'memory';
  }

  /** Real LinkedIn OAuth (OpenID Connect) — only when a client id is set. */
  get linkedInOAuthEnabled(): boolean {
    return Boolean(this.get('LINKEDIN_CLIENT_ID'));
  }

  get linkedInClientId(): string {
    return this.get('LINKEDIN_CLIENT_ID', '');
  }

  get linkedInClientSecret(): string {
    return this.get('LINKEDIN_CLIENT_SECRET', '');
  }

  get linkedInRedirectUri(): string {
    return this.get(
      'LINKEDIN_REDIRECT_URI',
      `${this.apiUrl}/api/v1/identity/linkedin/callback`,
    );
  }

  get jwtAccessSecret(): string {
    return this.get('JWT_ACCESS_SECRET', 'dev-access-secret');
  }

  get jwtRefreshSecret(): string {
    return this.get('JWT_REFRESH_SECRET', 'dev-refresh-secret');
  }

  get jwtAccessTtl(): number {
    return Number(this.get('JWT_ACCESS_TTL', '900'));
  }

  get jwtRefreshTtl(): number {
    return Number(this.get('JWT_REFRESH_TTL', '604800'));
  }

  get webUrl(): string {
    return this.get('WEB_URL', 'http://localhost:5173');
  }

  get apiUrl(): string {
    return this.get('API_URL', 'http://localhost:3000');
  }
}
