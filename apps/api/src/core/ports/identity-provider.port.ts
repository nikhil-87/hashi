import type { IdentityProfile } from '@hashi/shared-types';

/**
 * Identity ingestion port. A user "connects" a professional network and we
 * receive a normalized IdentityProfile (career data + connections with degree).
 *
 * Reality check: LinkedIn has no public API for a member's connections, so the
 * production implementations are (a) OAuth for basic profile and (b) the user's
 * own data export for connections. MockLinkedInProvider simulates the full
 * experience for the demo. Business logic depends only on this interface.
 */
export interface IdentityProvider {
  readonly name: string;
  fetchIdentity(userId: string): Promise<IdentityProfile>;
}

export const IDENTITY_PROVIDER = Symbol('IDENTITY_PROVIDER');
