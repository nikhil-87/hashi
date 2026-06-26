import { z } from 'zod';
import { explainableScoreSchema } from './scoring.js';
import { connectionDegreeSchema } from './connection.js';
import { referralPathSchema } from './referral.js';

/** Outreach outcome a user can self-report for a referrer. */
export const outreachStatusSchema = z.enum([
  'not_sent',
  'sent',
  'got_referral',
  'no_response',
]);
export type OutreachStatus = z.infer<typeof outreachStatusSchema>;

/** One ranked referrer within a job analysis. */
export const rankedReferrerSchema = z.object({
  /** Stable rank position across the full analysis (1-based). */
  rank: z.number().int(),
  personId: z.string(),
  fullName: z.string(),
  title: z.string().optional(),
  company: z.string().optional(),
  degree: connectionDegreeSchema,
  /** Explainable referral score driving the ranking. */
  score: explainableScoreSchema,
  /** Best path from the user to this referrer. */
  path: referralPathSchema.nullable(),
  /** A message crafted specifically for this person (user-editable). */
  message: z.string(),
  /** True when the message came from the deterministic fallback. */
  messageFallback: z.boolean(),
  /** Self-reported outreach status (informational, lightly used). */
  outreachStatus: outreachStatusSchema.default('not_sent'),
});
export type RankedReferrer = z.infer<typeof rankedReferrerSchema>;

export const jobAnalysisStatusSchema = z.enum([
  'analyzing',
  'ready',
  'failed',
]);
export type JobAnalysisStatus = z.infer<typeof jobAnalysisStatusSchema>;

/** A saved job-referral analysis: company + role + ranked referrers. */
export const jobAnalysisSchema = z.object({
  id: z.string(),
  companyName: z.string(),
  role: z.string(),
  applyLink: z.string().url().nullable(),
  status: jobAnalysisStatusSchema,
  /** Referrers revealed so far (grows in batches of 10). */
  referrers: z.array(rankedReferrerSchema),
  /** Total referrers found for this company (the full candidate pool). */
  totalAvailable: z.number().int(),
  /** Whether another batch can be revealed. */
  hasMore: z.boolean(),
  createdAt: z.string().datetime(),
});
export type JobAnalysis = z.infer<typeof jobAnalysisSchema>;

/** Lightweight summary for the "previously analyzed jobs" list. */
export const jobAnalysisSummarySchema = z.object({
  id: z.string(),
  companyName: z.string(),
  role: z.string(),
  applyLink: z.string().url().nullable(),
  referrerCount: z.number().int(),
  totalAvailable: z.number().int(),
  topScore: z.number(),
  createdAt: z.string().datetime(),
});
export type JobAnalysisSummary = z.infer<typeof jobAnalysisSummarySchema>;

export const createJobAnalysisRequestSchema = z.object({
  companyName: z.string().min(1),
  role: z.string().min(1),
  applyLink: z.string().url().optional(),
});
export type CreateJobAnalysisRequest = z.infer<
  typeof createJobAnalysisRequestSchema
>;

/** A company suggestion from network-backed search. */
export const companySuggestionSchema = z.object({
  name: z.string(),
  /** How many of the user's connections work here. */
  connectionCount: z.number().int(),
  /** Closest degree of any connection there. */
  closestDegree: connectionDegreeSchema.nullable(),
});
export type CompanySuggestion = z.infer<typeof companySuggestionSchema>;

/** Request to edit a referrer's outreach message. */
export const updateMessageRequestSchema = z.object({
  personId: z.string(),
  message: z.string().min(1),
});
export type UpdateMessageRequest = z.infer<typeof updateMessageRequestSchema>;

/** Request to set a referrer's self-reported outreach status. */
export const updateOutreachStatusRequestSchema = z.object({
  personId: z.string(),
  status: outreachStatusSchema,
});
export type UpdateOutreachStatusRequest = z.infer<
  typeof updateOutreachStatusRequestSchema
>;

/**
 * Community outreach stats for a company (+ optional role). Purely
 * informational — self-reported and explicitly NOT a ranking factor, since it
 * can be gamed. Shown only to set expectations.
 */
export const communityStatsSchema = z.object({
  companyName: z.string(),
  role: z.string().nullable(),
  /** How many outreach attempts were self-reported as sent. */
  sent: z.number().int(),
  /** How many self-reported a referral received. */
  gotReferral: z.number().int(),
  /** gotReferral / sent as a percentage (0-100), or null when too little data. */
  successRate: z.number().nullable(),
  /** True when there's enough data to show a meaningful rate. */
  hasEnoughData: z.boolean(),
});
export type CommunityStats = z.infer<typeof communityStatsSchema>;
