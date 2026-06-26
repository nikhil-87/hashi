import { Inject, Injectable } from '@nestjs/common';
import type {
  AuthResponse,
  ConnectIdentityResult,
  IdentityProfile,
} from '@hashi/shared-types';
import { v4 as uuid } from 'uuid';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import { IDENTITY_PROVIDER } from '../../core/ports/identity-provider.port';
import type { IdentityProvider } from '../../core/ports/identity-provider.port';
import { ConnectionsService } from '../connections/connections.service';
import { AuthService } from '../auth/auth.service';

/**
 * Connects a professional identity (LinkedIn, simulated in the demo): pulls the
 * user's career data into their profile and imports their network — including
 * each connection's degree — through the source-agnostic ConnectionProvider.
 */
@Injectable()
export class IdentityService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    @Inject(IDENTITY_PROVIDER) private readonly identity: IdentityProvider,
    private readonly connections: ConnectionsService,
    private readonly auth: AuthService,
  ) {}

  /**
   * Zero-config "Sign in with LinkedIn": fetch a simulated identity, create or
   * find the user, populate their profile + network, and return a session. This
   * is what powers the single sign-in button when real OAuth isn't configured.
   */
  async signInWithSimulatedLinkedIn(): Promise<AuthResponse> {
    const identity = await this.identity.fetchIdentity(`signin-${uuid()}`);
    const email =
      identity.profile.email ??
      `${identity.fullName.replace(/\s+/g, '.').toLowerCase()}@example.com`;
    const user = await this.auth.findOrCreateIdentityUser(
      email,
      identity.fullName,
      identity.avatarUrl ?? null,
    );
    await this.populate(user.id, identity);
    return this.auth.issueSession(user);
  }

  /** Re-sync an already signed-in user's profile + network from the provider. */
  async connect(userId: string): Promise<ConnectIdentityResult> {
    const identity = await this.identity.fetchIdentity(userId);
    const imported = await this.populate(userId, identity);
    return {
      provider: this.identity.name,
      importedConnections: imported,
      profileUpdated: true,
    };
  }

  /** Stores the fetched profile + network for a user. Returns import count. */
  private async populate(
    userId: string,
    identity: IdentityProfile,
  ): Promise<number> {
    const p = identity.profile;

    // 1. Enrich the lightweight profile fields used across the app.
    await this.store.profiles.upsert(userId, {
      headline: p.headline,
      location: p.location,
      currentCompany: p.experience.find((e) => e.isCurrent)?.company,
      currentTitle: p.experience.find((e) => e.isCurrent)?.title,
      skills: p.skills,
      schools: p.education.map((e) => e.school),
    });

    // 2. Persist the full structured profile (education/societies/sports/etc.)
    //    so scoring and job-match use the same candidate signals as a resume.
    const existing = await this.store.resumes.findLatestByUser(userId);
    if (!existing) {
      await this.store.resumes.create({
        userId,
        fileUrl: 'linkedin://profile',
        fileName: 'linkedin-profile',
        status: 'ready',
        structured: p,
      });
    } else {
      await this.store.resumes.update(existing.id, { structured: p });
    }

    // 3. Import the network (with degrees) via the connection provider.
    await this.store.connections.deleteByUser(userId);
    const result = await this.connections.import(userId, {
      source: 'manual',
      payload: identity.connections,
    });
    return result.imported;
  }
}
