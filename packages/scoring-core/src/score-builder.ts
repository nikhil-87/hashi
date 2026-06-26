import type {
  ExplainableScore,
  Reason,
  ScoreFactor,
} from '@hashi/shared-types';
import { clamp, round } from './math.js';
import { REASON_THRESHOLD, SCORING_VERSION } from './config.js';

export interface FactorInput {
  code: string;
  label: string;
  /** Normalized signal in [0, 1]. */
  value: number;
  weight: number;
  /** Optional human detail for the reason, e.g. "Both at NIT Trichy". */
  detail?: string;
  /** Override reason text; defaults to label. */
  positiveLabel?: string;
  negativeLabel?: string;
}

/**
 * Builds a canonical ExplainableScore from weighted factors. The final score
 * is the weighted sum scaled to [0, 100], and reasons are derived from the
 * factors whose contribution clears the threshold.
 */
export function buildScore(factors: FactorInput[]): ExplainableScore {
  const breakdown: ScoreFactor[] = factors.map((f) => {
    const value = clamp(f.value);
    const contribution = value * f.weight;
    return {
      code: f.code,
      label: f.label,
      value: round(value, 3),
      weight: f.weight,
      contribution: round(contribution, 4),
    };
  });

  const total = breakdown.reduce((acc, f) => acc + f.contribution, 0);
  const score = round(clamp(total) * 100);

  const reasons: Reason[] = [];
  for (const f of factors) {
    const value = clamp(f.value);
    const contribution = value * f.weight;
    if (contribution >= REASON_THRESHOLD && value > 0.15) {
      reasons.push({
        code: f.code,
        label: f.positiveLabel ?? f.label,
        kind: 'positive',
        detail: f.detail,
        weight: round(f.weight, 3),
      });
    } else if (value <= 0.15 && f.weight >= 0.12) {
      // A high-weight signal that is essentially absent is a useful negative.
      reasons.push({
        code: f.code,
        label: f.negativeLabel ?? `Limited ${f.label.toLowerCase()}`,
        kind: 'negative',
        detail: f.detail,
        weight: round(f.weight, 3),
      });
    }
  }

  // Strongest contributors first.
  reasons.sort((a, b) => (b.weight ?? 0) - (a.weight ?? 0));

  return { score, reasons, breakdown, scoringVersion: SCORING_VERSION };
}

/** Convenience: the positive reason labels as plain strings. */
export function positiveReasons(score: ExplainableScore): string[] {
  return score.reasons.filter((r) => r.kind === 'positive').map((r) => r.label);
}

/** Convenience: the negative reason labels as plain strings. */
export function negativeReasons(score: ExplainableScore): string[] {
  return score.reasons.filter((r) => r.kind === 'negative').map((r) => r.label);
}
