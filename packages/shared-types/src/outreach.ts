import { z } from 'zod';

export const outreachToneSchema = z.enum([
  'professional',
  'warm',
  'concise',
  'enthusiastic',
]);
export type OutreachTone = z.infer<typeof outreachToneSchema>;

/** The referral-ready package generated for an employee/referrer. */
export const outreachPackageSchema = z.object({
  id: z.string(),
  status: z.enum(['processing', 'ready', 'failed']),
  /** Personalized intro message (AI-enhanced, never generic). */
  introMessage: z.string(),
  candidateSummary: z.string(),
  keySkills: z.array(z.string()),
  relevantExperience: z.array(z.string()),
  relevantProjects: z.array(z.string()),
  roleMatchAnalysis: z.string(),
  recruiterSummary: z.string(),
  employeeSummary: z.string(),
  resumeLink: z.string().url().nullable(),
  profileLink: z.string().url().nullable(),
  /** True when produced by the deterministic fallback (AI unavailable). */
  isFallback: z.boolean().default(false),
  createdAt: z.string().datetime(),
});
export type OutreachPackage = z.infer<typeof outreachPackageSchema>;

export const generatePackageRequestSchema = z.object({
  targetId: z.string(),
  personId: z.string(),
  tone: outreachToneSchema.default('professional'),
});
export type GeneratePackageRequest = z.infer<
  typeof generatePackageRequestSchema
>;

/** An actionable coaching suggestion to raise referral success probability. */
export const coachSuggestionSchema = z.object({
  id: z.string(),
  title: z.string(),
  detail: z.string(),
  /** Estimated positive impact on success probability, in points. */
  impact: z.number(),
  category: z.enum(['profile', 'skills', 'projects', 'network', 'resume']),
});
export type CoachSuggestion = z.infer<typeof coachSuggestionSchema>;
