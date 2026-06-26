import { z } from 'zod';
import { rawConnectionSchema } from './connection.js';
import { structuredResumeSchema } from './resume.js';

/**
 * The full payload an IdentityProvider returns when a user "connects" a
 * professional network. In production this maps from OAuth + data export; in
 * the demo a MockLinkedInProvider synthesizes it. Business logic only depends
 * on this shape, never on LinkedIn specifics.
 */
export const identityProfileSchema = z.object({
  fullName: z.string(),
  headline: z.string().optional(),
  location: z.string().optional(),
  avatarUrl: z.string().url().optional(),
  /** Structured career data extracted from the profile. */
  profile: structuredResumeSchema,
  /** The user's network, each tagged with a connection degree. */
  connections: z.array(rawConnectionSchema),
});
export type IdentityProfile = z.infer<typeof identityProfileSchema>;

/** Result of connecting an identity source. */
export const connectIdentityResultSchema = z.object({
  provider: z.string(),
  importedConnections: z.number().int(),
  profileUpdated: z.boolean(),
});
export type ConnectIdentityResult = z.infer<typeof connectIdentityResultSchema>;
