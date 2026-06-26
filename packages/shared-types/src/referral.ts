import { z } from 'zod';
import { explainableScoreSchema, explainableProbabilitySchema } from './scoring.js';
import { companySchema } from './job.js';

/** A single hop in a referral path: You -> Rahul -> Amit. */
export const pathNodeSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  title: z.string().optional(),
  company: z.string().optional(),
  /** Degree from the user: 0 = you, 1 = direct, 2 = second-degree, ... */
  degree: z.number().int().min(0),
  isTarget: z.boolean().default(false),
});
export type PathNode = z.infer<typeof pathNodeSchema>;

export const referralPathSchema = z.object({
  id: z.string(),
  nodes: z.array(pathNodeSchema),
  /** Deterministic strength of this path, explainable. */
  strength: explainableScoreSchema,
  hops: z.number().int(),
});
export type ReferralPath = z.infer<typeof referralPathSchema>;

/** A user's intent to get a referral at a company for a role. */
export const referralTargetSchema = z.object({
  id: z.string(),
  company: companySchema,
  role: z.string(),
  createdAt: z.string().datetime(),
});
export type ReferralTarget = z.infer<typeof referralTargetSchema>;

export const createReferralTargetRequestSchema = z.object({
  companyId: z.string().optional(),
  companyName: z.string().optional(),
  role: z.string().min(1),
});
export type CreateReferralTargetRequest = z.infer<
  typeof createReferralTargetRequestSchema
>;

/** A recommendation card on the discovery page. */
export const referralRecommendationSchema = z.object({
  id: z.string(),
  company: companySchema,
  role: z.string().optional(),
  referralScore: explainableScoreSchema,
  bestPath: referralPathSchema.nullable(),
  topConnectionName: z.string().optional(),
});
export type ReferralRecommendation = z.infer<
  typeof referralRecommendationSchema
>;

/** Candidate <-> Job match result. */
export const jobMatchSchema = z.object({
  jobId: z.string(),
  match: explainableScoreSchema,
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
});
export type JobMatch = z.infer<typeof jobMatchSchema>;

/** Likelihood of receiving a response to a referral request. */
export const successPredictionSchema = z.object({
  personId: z.string(),
  targetId: z.string(),
  prediction: explainableProbabilitySchema,
  increases: z.array(z.string()),
  decreases: z.array(z.string()),
});
export type SuccessPrediction = z.infer<typeof successPredictionSchema>;

/** Whether the candidate is ready to ask for a referral. */
export const readinessSchema = z.object({
  readiness: explainableScoreSchema,
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  recommendations: z.array(z.string()),
});
export type Readiness = z.infer<typeof readinessSchema>;
