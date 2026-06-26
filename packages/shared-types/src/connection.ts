import { z } from 'zod';

/** Where a connection was ingested from. New sources can be added freely. */
export const connectionSourceSchema = z.enum([
  'csv',
  'manual',
  'mock',
  'linkedin',
]);
export type ConnectionSource = z.infer<typeof connectionSourceSchema>;

export const senioritySchema = z.enum([
  'intern',
  'junior',
  'mid',
  'senior',
  'staff',
  'principal',
  'manager',
  'director',
  'executive',
  'unknown',
]);
export type Seniority = z.infer<typeof senioritySchema>;

/**
 * LinkedIn-style degree of connection:
 * 1 = 1st (direct), 2 = 2nd, 3 = 3rd, 4 = beyond ("3+").
 */
export const connectionDegreeSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);
export type ConnectionDegree = z.infer<typeof connectionDegreeSchema>;

/** Human label for a degree, e.g. "2nd". */
export function degreeLabel(degree: ConnectionDegree): string {
  return degree === 4 ? '3+' : `${degree}${ordinal(degree)}`;
}
function ordinal(n: number): string {
  return n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th';
}

/**
 * Canonical, source-agnostic shape every ConnectionProvider maps to.
 * Business logic only ever sees this — never CSV rows, LinkedIn payloads, etc.
 * Swapping the ingestion source requires zero changes downstream.
 */
export const rawConnectionSchema = z.object({
  /** Provider-local stable id if available (used for dedupe/upsert). */
  externalId: z.string().optional(),
  fullName: z.string().min(1),
  headline: z.string().optional(),
  currentCompany: z.string().optional(),
  currentTitle: z.string().optional(),
  seniority: senioritySchema.optional(),
  previousCompanies: z.array(z.string()).default([]),
  schools: z.array(z.string()).default([]),
  degrees: z.array(z.string()).default([]),
  skills: z.array(z.string()).default([]),
  location: z.string().optional(),
  email: z.string().email().optional(),
  profileUrl: z.string().url().optional(),
  /**
   * Optional hints the source may provide about the relationship strength,
   * normalized to [0, 1]. Absence is fine — engines fall back to heuristics.
   */
  relationshipHint: z.number().min(0).max(1).optional(),
  /**
   * LinkedIn-style degree of connection (1st/2nd/3rd/3+). Closer degrees make
   * stronger referral paths. Absent sources default to 1st-degree on import.
   */
  degree: connectionDegreeSchema.optional(),
  /** ISO timestamp of last known interaction, if the source knows it. */
  lastInteractionAt: z.string().datetime().optional(),
  /** Free-form tags the source may attach (e.g. "alumni", "ex-colleague"). */
  tags: z.array(z.string()).default([]),
});
export type RawConnection = z.infer<typeof rawConnectionSchema>;

/** A persisted connection (a node + edge from the user). */
export const connectionSchema = rawConnectionSchema.extend({
  id: z.string(),
  source: connectionSourceSchema,
  degree: connectionDegreeSchema,
  relationshipStrength: z.number().min(0).max(1),
  activityScore: z.number().min(0).max(1),
  createdAt: z.string().datetime(),
});
export type Connection = z.infer<typeof connectionSchema>;

/** Request body for importing connections from any source. */
export const importConnectionsRequestSchema = z.object({
  source: connectionSourceSchema,
  /** For csv: raw text. For mock: a count. For manual: a RawConnection[]. */
  payload: z.union([
    z.string(),
    z.number().int().positive(),
    z.array(rawConnectionSchema),
  ]),
});
export type ImportConnectionsRequest = z.infer<
  typeof importConnectionsRequestSchema
>;
