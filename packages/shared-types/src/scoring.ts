import { z } from 'zod';

/**
 * Explainability is structural in Hashi. Every score carries the reasons and
 * factor breakdown that produced it, so the UI never shows a bare number.
 */

export const reasonKindSchema = z.enum(['positive', 'negative', 'neutral']);
export type ReasonKind = z.infer<typeof reasonKindSchema>;

export const reasonSchema = z.object({
  /** Stable machine code, e.g. "same_college". */
  code: z.string(),
  /** Human-readable label, e.g. "Same College". */
  label: z.string(),
  kind: reasonKindSchema,
  /** Optional supporting detail, e.g. "Both attended NIT Trichy". */
  detail: z.string().optional(),
  /** Relative contribution to the score in [0, 1]. */
  weight: z.number().min(0).max(1).optional(),
});
export type Reason = z.infer<typeof reasonSchema>;

export const scoreFactorSchema = z.object({
  code: z.string(),
  label: z.string(),
  /** Raw normalized signal value in [0, 1]. */
  value: z.number().min(0).max(1),
  /** Weight applied to this factor in [0, 1]. */
  weight: z.number().min(0).max(1),
  /** value * weight, for transparency. */
  contribution: z.number(),
});
export type ScoreFactor = z.infer<typeof scoreFactorSchema>;

/**
 * The canonical explainable score returned by every deterministic engine.
 */
export const explainableScoreSchema = z.object({
  /** Final score in [0, 100]. */
  score: z.number().min(0).max(100),
  reasons: z.array(reasonSchema),
  breakdown: z.array(scoreFactorSchema),
  /** Version of the scoring config used, for auditability. */
  scoringVersion: z.string(),
});
export type ExplainableScore = z.infer<typeof explainableScoreSchema>;

/** A probability in [0, 1] with the same explainability contract. */
export const explainableProbabilitySchema = explainableScoreSchema.extend({
  probability: z.number().min(0).max(1),
});
export type ExplainableProbability = z.infer<typeof explainableProbabilitySchema>;
