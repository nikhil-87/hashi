import { roleAware } from '../config.js';
import { roleFamilyOf, sameRoleFamily } from '../role.js';

export interface RankableCandidate {
  /** Base referral strength score in [0, 100]. */
  baseScore: number;
  /** The connection's job title, for role-family matching. */
  title?: string;
}

export interface RankedCandidate<T extends RankableCandidate> {
  candidate: T;
  /** Role-adjusted score in [0, 100]. */
  adjustedScore: number;
  roleAdjusted: boolean;
}

/**
 * Role-Aware Ranking. Boosts connections in the target role family and
 * de-prioritizes off-family roles — unless an off-family path is significantly
 * stronger (override margin), in which case it is kept near the top.
 */
export function rankRoleAware<T extends RankableCandidate>(
  candidates: T[],
  targetRole: string | undefined,
): RankedCandidate<T>[] {
  const targetFamily = roleFamilyOf(targetRole);

  const maxBase = candidates.reduce((m, c) => Math.max(m, c.baseScore), 0) || 1;

  const ranked = candidates.map((candidate): RankedCandidate<T> => {
    if (!targetFamily) {
      return { candidate, adjustedScore: candidate.baseScore, roleAdjusted: false };
    }

    const isMatch = sameRoleFamily(targetRole, candidate.title);
    let adjusted = candidate.baseScore;
    let roleAdjusted = false;

    if (isMatch) {
      adjusted = candidate.baseScore * roleAware.matchBoost;
      roleAdjusted = true;
    } else {
      // Off-family: penalize unless the base path is much stronger.
      const relativeStrength = candidate.baseScore / maxBase;
      if (relativeStrength < 1 - roleAware.overrideMargin) {
        adjusted = candidate.baseScore * roleAware.offPenalty;
        roleAdjusted = true;
      }
    }

    return {
      candidate,
      adjustedScore: Math.min(100, Math.round(adjusted)),
      roleAdjusted,
    };
  });

  ranked.sort((a, b) => b.adjustedScore - a.adjustedScore);
  return ranked;
}
