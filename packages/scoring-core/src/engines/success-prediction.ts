import type { ExplainableProbability, SuccessPrediction } from '@hashi/shared-types';
import { clamp, normalize, round } from '../math.js';
import { successPredictionWeights as W } from '../config.js';
import { SCORING_VERSION } from '../config.js';
import type { ScoreFactor } from '@hashi/shared-types';
import type { ConnectionSignals } from './types.js';

export interface SuccessInputs {
  connection: ConnectionSignals;
  /** [0,1] similarity between candidate and connection profiles. */
  profileSimilarity: number;
  /** [0,1] candidate overall quality (readiness-derived). */
  candidateQuality: number;
  /** [0,1] referral strength of the chosen path. */
  referralStrength: number;
  personId: string;
  targetId: string;
}

/**
 * Predicts the probability of receiving a response. Returns probability in
 * [0,1] plus the factors that increase or decrease it.
 */
export function predictSuccess(inputs: SuccessInputs): SuccessPrediction {
  const { connection } = inputs;

  const entries = [
    {
      code: 'relationship_strength',
      label: 'Relationship strength',
      value: connection.relationshipStrength,
      weight: W.relationshipStrength,
    },
    {
      code: 'mutual_connections',
      label: 'Mutual connections',
      value: normalize(connection.mutualConnections, 0, 10),
      weight: W.mutualConnections,
    },
    {
      code: 'profile_similarity',
      label: 'Profile similarity',
      value: clamp(inputs.profileSimilarity),
      weight: W.profileSimilarity,
    },
    {
      code: 'target_activity',
      label: 'Target is active',
      value: connection.activityScore,
      weight: W.targetActivity,
    },
    {
      code: 'candidate_quality',
      label: 'Candidate quality',
      value: clamp(inputs.candidateQuality),
      weight: W.candidateQuality,
    },
    {
      code: 'referral_strength',
      label: 'Referral path strength',
      value: clamp(inputs.referralStrength),
      weight: W.referralStrength,
    },
  ];

  const breakdown: ScoreFactor[] = entries.map((e) => ({
    code: e.code,
    label: e.label,
    value: round(clamp(e.value), 3),
    weight: e.weight,
    contribution: round(clamp(e.value) * e.weight, 4),
  }));

  const probability = clamp(
    breakdown.reduce((acc, f) => acc + f.contribution, 0),
  );

  const prediction: ExplainableProbability = {
    score: round(probability * 100),
    probability: round(probability, 3),
    breakdown,
    scoringVersion: SCORING_VERSION,
    reasons: breakdown
      .filter((f) => f.contribution >= 0.05)
      .map((f) => ({
        code: f.code,
        label: f.label,
        kind: 'positive' as const,
        weight: f.weight,
      })),
  };

  // Sort signals by how far they sit from their potential to derive levers.
  const increases = entries
    .filter((e) => clamp(e.value) >= 0.5)
    .sort((a, b) => b.value * b.weight - a.value * a.weight)
    .map((e) => e.label);

  const decreases = entries
    .filter((e) => clamp(e.value) < 0.4 && e.weight >= 0.12)
    .sort((a, b) => b.weight - a.weight)
    .map((e) => `Low ${e.label.toLowerCase()}`);

  return {
    personId: inputs.personId,
    targetId: inputs.targetId,
    prediction,
    increases,
    decreases,
  };
}
